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

driver_version=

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
  # Manual Menu fallback sweep. Edge 127 and 128 match the first three version components.
  firefox-129)
    version=129.0
    archive=firefox-$version.tar.bz2
    digest=878a042f49ee34314bde9ca70a0f93c0941c247c72f17b87d904024bef2b27ad
    ;;
  firefox-130)
    version=130.0
    archive=firefox-$version.tar.bz2
    digest=d5246cea96094146cb4403df7797df3000e94d9c9b7e6101700283a347d03ef9
    ;;
  firefox-131)
    version=131.0
    archive=firefox-$version.tar.bz2
    digest=4ca8504a62a31472ecb8c3a769d4301dd4ac692d4cc5d51b8fe2cf41e7b11106
    ;;
  firefox-132)
    version=132.0
    archive=firefox-$version.tar.bz2
    digest=e3a6f9a68ac72f5df01fac8c97c6de1a353af4b350b8c8b49b2c26c1fbbb2538
    ;;
  firefox-133)
    version=133.0
    archive=firefox-$version.tar.bz2
    digest=63cb097174d429043ad128341358d14cdb5d4c9d05d035d9e3094634ceaf22c2
    ;;
  firefox-134)
    version=134.0
    archive=firefox-$version.tar.bz2
    digest=f232764ff33abddba8e7a90f6bd7de7d73ff79b9104abe3a2477f68af287cbcd
    ;;
  firefox-135)
    version=135.0
    archive=firefox-$version.tar.xz
    digest=6fcc1a2f95a6b232af82b4b7644566638c5df349e3095c65b7c18d1a63412d3d
    ;;
  firefox-136)
    version=136.0
    archive=firefox-$version.tar.xz
    digest=5222f51caacfccaf0f0cf795117f0ad37422fe9d413ef18f2c171e1622b9455a
    ;;
  firefox-137)
    version=137.0
    archive=firefox-$version.tar.xz
    digest=4d2d0a64a11f8aab7a1be583e1e4cddfaf2671967212b369a87489f3c11c3ac9
    ;;
  firefox-138)
    version=138.0
    archive=firefox-$version.tar.xz
    digest=a9b83684f6fa9eecf29c79119bab9239c4255ac53ce12126ced524cc8c7da758
    ;;
  firefox-139)
    version=139.0
    archive=firefox-$version.tar.xz
    digest=1e3eab20cb84af1510b22e663438bd31ee1473652e10eb48661dcc6f1c0bbbe8
    ;;
  firefox-140)
    version=140.0
    archive=firefox-$version.tar.xz
    digest=ca3469774734743b878bca2cfb7efb7b8a8eb4a3c15c2f1f427fbc0472ad3f6e
    ;;
  firefox-141)
    version=141.0
    archive=firefox-$version.tar.xz
    digest=2e96728330c1ffc90dbf45ecd10a82237e4ee528245888954000e67435494829
    ;;
  firefox-142)
    version=142.0
    archive=firefox-$version.tar.xz
    digest=da8897a6a618e73878e6022a2bece76af509c304c73ae5c53dc523d35cb7bae6
    ;;
  firefox-143)
    version=143.0
    archive=firefox-$version.tar.xz
    digest=1c87a9de21941a15177384d4820a6aa3c7dacb38d34089c73a621734ebf1ea9a
    ;;
  firefox-144)
    version=144.0
    archive=firefox-$version.tar.xz
    digest=c66a48222ff67d51560240d321895c6926c9b3af345cbf688ced8517781d88d1
    ;;
  firefox-145)
    version=145.0
    archive=firefox-$version.tar.xz
    digest=00fb922cda6bab971e02bcbfb77923b0a234388ed7d77c23506ca0a1a61d4a86
    ;;
  firefox-146)
    version=146.0
    archive=firefox-$version.tar.xz
    digest=8d56f479cc398a537a60a3fa20dca92d8a41925113d3a67f534881a4e4d7e344
    ;;
  chrome-127)
    version=127.0.6533.119
    digest=1c7682c24aed2c61cd39b42899c758af07a8204fd7b97cdb5e315e3e8dae920c
    driver_digest=e84e8b6900b1fb65ddfef8e36a2411def26090fecbe0c46403b05bd234eb6a47
    ;;
  chrome-128)
    version=128.0.6613.137
    digest=c5d7da679f3a353ae4e4420ab113de06d4bd459152f5b17558390c02d9520566
    driver_digest=f041092f403fb7455a6da2871070b6587c32814a3e3c2b0a794d3d4aa4739151
    ;;
  chrome-129)
    version=129.0.6668.100
    digest=f23eb6fd0f0173c6d63155e1299f91a2991763d1d7d23769bada74e310b0fccc
    driver_digest=91f64cd4c61814b0464687fe7ab97a854b9aaaa17f523974b7d9848b0ec1f9f9
    ;;
  chrome-130)
    version=130.0.6723.116
    digest=3e71b99204dc191a8692048526a4ad41803b8b9035ea4ef14eb9b1d37331e1f1
    driver_digest=35b6751942cb589e8bde4733cf6dc7a1484693a56004e5dc8d994beede19e847
    ;;
  edge-127)
    version=127.0.2651.105
    digest=16fa81a3296ef1e5efe7097cb6dc66b2aac1904ccc2f6b90a7145bfa892511a9
    driver_version=127.0.2651.107
    driver_digest=83f606176d4a78a81c1c5fbe644c975590bc2a4d64bd16630b213276c7dcdb05
    ;;
  edge-128)
    version=128.0.2739.79
    digest=6238024b9d240927b76bb199021fe6e804d04759b61992638871755f5cc444f5
    driver_version=128.0.2739.81
    driver_digest=66a7b7fca41920c813263642ee5be105bb3b18f89fa09319a3b681ccf608aeb5
    ;;
  edge-129)
    version=129.0.2792.65
    digest=c6e0ad1e9b44d821b86a263b82edac596dca9b8a9f07413f2ff3c100221a28e7
    driver_digest=36811ca6700532a98c27f696f79aa06762d882408645e6d6a09f3ed2673a6951
    ;;
  edge-130)
    version=130.0.2849.68
    digest=a5a18b57cfd76d37a9b46bdb4b38272fd6fbb4889ecc7d610f60c9110e1ab374
    driver_digest=fd831ca9def2061be07e496d66c1b3ff8882b8c061615dc7f5122ffee05ee013
    ;;
  safari) ;;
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
    download driver.zip "https://msedgedriver.microsoft.com/${driver_version:-$version}/edgedriver_linux64.zip" "$driver_digest"
    dpkg-deb -x edge.deb .
    unzip -q driver.zip
    binary="$PWD/opt/microsoft/msedge/msedge"
    driver=("$PWD/msedgedriver" --port=4444)
    options=ms:edgeOptions
    args='["--headless=new","--no-sandbox"]'
    ;;
  safari)
    /usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' /Applications/Safari.app/Contents/Info.plist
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

"${driver[@]}" >"$logs/driver.log" 2>&1 &
if ! curl --fail --silent --output /dev/null --retry 20 --retry-all-errors --retry-delay 1 --max-time 2 "${WEBDRIVER_URL}status"; then
  printf 'WebDriver did not respond at %sstatus\n' "$WEBDRIVER_URL"
  cat "$logs/driver.log"
  exit 1
fi
WEBDRIVER_PICTURE_DIR="$logs" pnpm conformance:cloud "$browser"
