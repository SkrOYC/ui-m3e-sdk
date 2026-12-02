{ pkgs, inputs, ... }:

let
  oldestChromiumPkgs = import inputs.nixpkgs-oldest-chromium {
    system = pkgs.stdenv.hostPlatform.system;
  };
in
{
  # Node runs third-party tools; pnpm manages the workspace; npm publishes.
  languages.javascript = {
    enable = true;
    package = pkgs.nodejs_24;
    pnpm.enable = true;
    npm.enable = true;
    yarn.enable = true;
    yarn.package = pkgs.yarn-berry;
  };

  packages = [
    pkgs.git
    pkgs.bun
    pkgs.kotlin
    pkgs.jdk
    pkgs.playwright-driver.browsers
  ];

  # The npm `playwright` version must equal the nixpkgs driver version.
  env.PLAYWRIGHT_BROWSERS_PATH = "${pkgs.playwright-driver.browsers}";
  env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = "true";
  env.PLAYWRIGHT_DRIVER_VERSION = pkgs.playwright-driver.version;
  env.PLAYWRIGHT_MESA_EGL_VENDOR = "${pkgs.mesa}/share/glvnd/egl_vendor.d/50_mesa.json";
  env.PILOT_VISUAL_FONT_REGULAR = "${pkgs.roboto}/share/fonts/truetype/Roboto-Regular.ttf";
  env.PILOT_VISUAL_FONT_MEDIUM = "${pkgs.roboto}/share/fonts/truetype/Roboto-Medium.ttf";
  env.OLDEST_CHROMIUM_EXECUTABLE = "${oldestChromiumPkgs.chromium}/bin/chromium";
}
