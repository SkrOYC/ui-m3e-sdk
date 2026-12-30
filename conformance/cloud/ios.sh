#!/usr/bin/env bash
set -euo pipefail

logs="$RUNNER_TEMP/browser-verification"
work="$RUNNER_TEMP/menu-simulator"
mkdir "$work"
echo "Preparing the Simulator and XCUIAutomation for $GITHUB_SHA"
case "$TARGET" in
  ios-18)
    export DEVELOPER_DIR=/Applications/Xcode_16.4.app/Contents/Developer
    model=iPhone-16
    runtime=com.apple.CoreSimulator.SimRuntime.iOS-18-5
    ;;
  ios-latest-installed)
    model=iPhone-17
    runtime=$(xcrun simctl list runtimes -j | jq -er '
      [.runtimes[] | select(.isAvailable and (.name | startswith("iOS ")))]
      | max_by(.version | split(".") | map(tonumber)) | .identifier')
    ;;
  *) exit 2 ;;
esac
xcodebuild -version
xcrun simctl list runtimes -j | jq -er --arg id "$runtime" '
  .runtimes[] | select(.identifier == $id and .isAvailable) | [.name, .buildversion] | join(" ")'
echo "Creating a fresh $model Simulator"
device=$(xcrun simctl create Menu "com.apple.CoreSimulator.SimDeviceType.$model" "$runtime")
cleanup() {
  if [[ -n "${vite:-}" ]]; then kill "$vite" 2>/dev/null || true; fi
  xcrun simctl delete "$device"
}
trap cleanup EXIT

pnpm --filter @ui-m3e-sdk/conformance exec vite --strictPort >"$logs/fixture.log" 2>&1 &
vite=$!
if ! ready=$(curl -fs --retry 120 --retry-connrefused --retry-delay 1 --max-time 120 \
  "${WEBDRIVER_FIXTURE_URL}fixtures/harness-ready") || [[ "$ready" != ready ]]; then
  echo "Vite failed readiness"
  exit 1
fi
ready=$(curl -fsS http://127.0.0.1:4183/fixtures/harness-ready)
[[ "$ready" == ready ]] || { echo "The fixture host failed readiness"; exit 1; }
xcrun simctl bootstatus "$device" -b >/dev/null
safari=$(xcrun simctl get_app_container "$device" com.apple.mobilesafari app)
version=$(plutil -extract CFBundleShortVersionString raw "$safari/Info.plist")
build=$(plutil -extract CFBundleVersion raw "$safari/Info.plist")
echo "Mobile Safari $version build $build"
if [[ "$TARGET" == ios-latest-installed ]]; then
  xcrun simctl help launch
  xcrun simctl launch "$device" com.apple.mobilesafari
fi

cp conformance/cloud/MenuTouch.swift "$work/"
cd "$work"
if ! ruby -rxcodeproj -e 'puts Xcodeproj::VERSION' 2>/dev/null; then
  GEM_HOME="$(brew --prefix cocoapods)/libexec"
  PATH="$(brew --prefix ruby)/bin:$PATH"
  export GEM_HOME PATH
fi
ruby -rxcodeproj <<'RUBY'
puts "Generating the UI test with xcodeproj #{Xcodeproj::VERSION}"
project = Xcodeproj::Project.new('Menu.xcodeproj')
target = project.new_target(:ui_test_bundle, 'MenuTouch', :ios, '18.0', nil, :swift)
target.add_file_references([project.new_file('MenuTouch.swift')])
target.build_configurations.each do |config|
  config.build_settings.merge!('SWIFT_VERSION' => '5.0',
                               'PRODUCT_BUNDLE_IDENTIFIER' => 'org.example.MenuTouch',
                               'GENERATE_INFOPLIST_FILE' => 'YES')
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target, false)
scheme.add_test_target(target)
scheme.save_as(project.path, 'MenuTouch')
RUBY

echo "Opening the loopback pilot in Simulator at $(date -u +%FT%TZ)"
xcrun simctl help openurl
if ! opened=$(xcrun simctl openurl "$device" http://127.0.0.1:4183/pilot 2>&1); then
  printf '%s\n' "$opened" >&2
  [[ "$opened" == "An error was encountered processing the command (domain=NSPOSIXErrorDomain, code=60):"* ]] || exit 1
  echo "Simulator timed out opening the URL. Waiting for the original Safari request."
fi
if ! connected=$(curl -fs --retry 44 --retry-delay 1 --retry-max-time 45 --max-time 3 \
  http://127.0.0.1:4183/connected) || [[ "$connected" != ready ]]; then
  echo "Simulator did not load the Safari pilot"
  exit 1
fi
echo "Safari pilot connected at $(date -u +%FT%TZ)"
echo "Launching the Safari UI test with XCUIAutomation fast drag and tap"
if ! xcodebuild test -project Menu.xcodeproj -scheme MenuTouch -parallel-testing-enabled NO \
  -destination "platform=iOS Simulator,id=$device" -derivedDataPath "$work/build" \
  > "$work/xcodebuild.txt" 2>&1; then
  if grep -q '^Navigation ' "$logs/verification.log"; then
    echo "Safari navigation reached loopback. Inspect the last Menu observation."
  elif grep -q '^pilot passed ' "$logs/verification.log"; then
    echo "Safari confirmed the foreground click but did not open the first Menu case."
  elif grep -q '^pilot ready ' "$logs/verification.log"; then
    echo "Safari loaded the pilot but did not confirm the foreground click."
  else
    echo "Safari did not report a ready pilot control."
  fi
  grep -F "Menu pilot " "$work/xcodebuild.txt" || true
  grep -E '(error:|failed|Testing failed)' "$work/xcodebuild.txt" |
    sed -E 's@/[^ ]+/MenuTouch.swift@MenuTouch.swift@g' | tail -20 || true
  exit 1
fi
grep -F "Menu pilot " "$work/xcodebuild.txt" || true
curl -fsS http://127.0.0.1:4183/results
