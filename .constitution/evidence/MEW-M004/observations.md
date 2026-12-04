# Shape regeneration on Linux

The pinned devenv toolchain ran `pnpm intake:check` on Linux and exited successfully. The check fetched the pinned AndroidX commit and verified the published `androidx.graphics:graphics-shapes:1.0.1` source checksum before generating the artifacts.

All four generated shape artifacts matched byte for byte, including provenance. They cover 35 shapes, 8 morph pairs, and 40 morph samples. All six generated token artifacts also matched byte for byte.

Linux is the required regeneration host. Reopen the cross-host reproducibility obligation if another regeneration host becomes required. This run verifies Linux regeneration.
