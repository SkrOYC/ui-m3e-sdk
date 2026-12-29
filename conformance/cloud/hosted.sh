#!/usr/bin/env bash
set -euo pipefail

target=$1
browser=${target%%-*}
logs="$RUNNER_TEMP/browser-verification"
workspace=$PWD
mkdir "$RUNNER_TEMP/binaries"
cd "$RUNNER_TEMP/binaries"

download() {
  curl --fail --silent --show-error --location --retry 3 --max-time 120 --output "$1" "$2"
  printf '%s  %s\n' "$3" "$1" | sha256sum --check
}

# Linux desktop pins for the 2026-12-29 NFC-05 window.
case "$target" in
  firefox)
    version=128.0
    archive=firefox-$version.tar.bz2
    digest=dce89cff7286c1bd4dd906fb9123e6136f1a1ecb7a6d674c53566c319cc85c4d
    ;;
  firefox-current)
    version=162.0.2
    archive=firefox-$version.tar.xz
    digest=3d49013a713e8b3d17782bfc691fc1990f8a29b95c6548b6916b9c7a15106a31
    ;;
  chrome-floor)
    version=126.0.6478.182
    digest=b76e2376c7e2b619ae45361281806f21295e8abaf50c4bde7749fb67199f8b4b
    driver_digest=55e08d7812ac299d9b10ce99f652496815518d2d695b680ad8332f9a085f3440
    ;;
  chrome)
    version=159.0.8154.112
    digest=6b10f4a9d82f26bff4c2ad4884f3ff955245de7cd8c9ec0745eee485fdd2f4eb
    driver_digest=98c73c3882ea75f7783d6e746ce5e9d03e81132a28c40394e68a52859acd9fa2
    ;;
  edge-floor)
    version=126.0.2592.87
    digest=9ed71ec2201cfe10d417dc225110979bc4f1a9ab6f10f5da4d49fc91b9732b4a
    driver_digest=a2c730f033841a7eaeb455643892a3ea82c68b46de7401ba961ae193826e41a0
    ;;
  edge)
    version=159.0.4402.72
    digest=1cb6ff43d6bb9cb388353a1bc905a04c758bcb22a82aae6e7f1cef5ed8e159ea
    driver_digest=1d46794b8789149d55eb501cbd3f998e0390127507e7b1ad3789702d2b43528b
    ;;
  safari|ios) ;;
  *) exit 2 ;;
esac

case "$browser" in
  firefox)
    download "$archive" "https://archive.mozilla.org/pub/firefox/releases/$version/linux-x86_64/en-US/$archive" "$digest"
    download driver.tar.gz https://github.com/mozilla/geckodriver/releases/download/v0.37.1/geckodriver-v0.37.1-linux64.tar.gz \
      e815130ea95983e162ae91843b48d3a3ce991735635fce83a647afde21e09f7e
    tar -xf "$archive"
    tar -xf driver.tar.gz
    binary="$PWD/firefox/firefox"
    driver=("$PWD/geckodriver" --host 127.0.0.1 --port 4444)
    options=moz:firefoxOptions
    args='["-headless"]'
    ;;
  chrome)
    base="https://storage.googleapis.com/chrome-for-testing-public/$version/linux64"
    download chrome.zip "$base/chrome-linux64.zip" "$digest"
    download driver.zip "$base/chromedriver-linux64.zip" "$driver_digest"
    unzip -q chrome.zip
    unzip -q driver.zip
    binary="$PWD/chrome-linux64/chrome"
    driver=("$PWD/chromedriver-linux64/chromedriver" --port=4444)
    options=goog:chromeOptions
    args='["--headless=new","--no-sandbox"]'
    ;;
  edge)
    download edge.deb "https://packages.microsoft.com/repos/edge/pool/main/m/microsoft-edge-stable/microsoft-edge-stable_${version}-1_amd64.deb" "$digest"
    download driver.zip "https://msedgedriver.microsoft.com/$version/edgedriver_linux64.zip" "$driver_digest"
    dpkg-deb -x edge.deb .
    unzip -q driver.zip
    binary="$PWD/opt/microsoft/msedge/msedge"
    driver=("$PWD/msedgedriver" --port=4444)
    options=ms:edgeOptions
    args='["--headless=new","--no-sandbox"]'
    ;;
  safari|ios)
    if [[ "$browser" == ios ]]; then
      xcodebuild -version
      device=$(xcrun simctl list devices available -j | jq -er '
        [.devices | to_entries[] | select(.key | contains("SimRuntime.iOS-18-")) |
          .value[] | select(.name == "iPhone 16") | .udid][0]')
      WEBDRIVER_IOS_CAPABILITIES=$(jq -cn --arg id "$device" '{"safari:deviceUDID": $id}')
      export WEBDRIVER_IOS_CAPABILITIES
    else
      /usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' /Applications/Safari.app/Contents/Info.plist
    fi
    sudo safaridriver --enable
    driver=(safaridriver -p 4444)
    ;;
esac

if [[ "$RUNNER_OS" == Linux ]]; then
  "$binary" --version
  capabilities=$(jq -cn --arg key "$options" --arg binary "$binary" --argjson args "$args" \
    '{platformName: "linux", ($key): {binary: $binary, args: $args}}')
  export "WEBDRIVER_${browser^^}_VERSION=$version"
  export "WEBDRIVER_${browser^^}_CAPABILITIES=$capabilities"
fi
"${driver[0]}" --version
cd "$workspace"
pnpm --filter @ui-m3e-sdk/conformance exec vite --strictPort >"$logs/fixture.log" 2>&1 &

# The readiness request waits for both Vite optimizers on cold starts.
if ! ready=$(curl --fail --silent --retry 120 --retry-connrefused --retry-delay 1 \
  --retry-max-time 120 --max-time 120 "${WEBDRIVER_FIXTURE_URL}fixtures/harness-ready") || [[ "$ready" != ready ]]; then
  printf 'Fixture harness did not become ready.\n'
  cat "$logs/fixture.log"
  exit 1
fi
printf 'Fixture base URL: %s\n' "$WEBDRIVER_FIXTURE_URL"

if [[ "$browser" == ios ]]; then
  # Keep simulator boot from competing with Vite's cold dependency scan.
  xcrun simctl bootstatus "$device" -b >/dev/null
  xcrun simctl list devices booted -j | jq -er --arg id "$device" '
    .devices | to_entries[] | select(.value | any(.udid == $id)) |
    "Booted iPhone 16 Simulator on " + .key'
  # simctl can accept openurl before Mobile Safari is able to load pages.
  node --input-type=module - "$device" <<'JS'
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";

let requested = false;
const server = createServer((request, response) => {
  if (request.method === "GET" && request.url === "/") {
    requested = true;
    console.info("Simulator requested the readiness page.");
    response.writeHead(200, { "Content-Type": "text/html", "Cache-Control": "no-store" });
    response.end(`<!doctype html><title>Safari readiness</title>
      <script>addEventListener("load", () => fetch("/loaded", { method: "POST" }));</script>`);
    return;
  }
  if (requested && request.method === "POST" && request.url === "/loaded") {
    const agent = request.headers["user-agent"] ?? "";
    if (!/iPhone.*AppleWebKit.*Mobile.*Safari/u.test(agent)) {
      console.error("The readiness signal did not come from iPhone Safari.");
      process.exitCode = 1;
    } else {
      console.info("Mobile Safari loaded the loopback page and ran its load handler.");
    }
    response.writeHead(204, { Connection: "close" }).end();
    clearTimeout(deadline);
    server.close();
    return;
  }
  response.writeHead(404).end();
});

const deadline = setTimeout(() => {
  console.error("No Mobile Safari load signal within 90 seconds.");
  process.exit(1);
}, 90_000);
server.listen(0, "127.0.0.1", () => {
  const url = `http://127.0.0.1:${server.address().port}/`;
  const result = spawnSync("xcrun", ["simctl", "openurl", process.argv[2], url], { timeout: 30_000 });
  if (result.status !== 0) {
    console.error("The simulator could not open the readiness URL.");
    process.exit(1);
  }
});
JS
fi
"${driver[@]}" >"$logs/driver.log" 2>&1 &
if ! curl --fail --silent --output /dev/null --retry 20 --retry-all-errors --retry-delay 1 --max-time 2 "${WEBDRIVER_URL}status"; then
  printf 'WebDriver did not respond at %sstatus\n' "$WEBDRIVER_URL"
  cat "$logs/driver.log"
  exit 1
fi
pnpm conformance:cloud "$browser"
