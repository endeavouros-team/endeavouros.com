---
title: "New DE and WM options and Live environment running Wayland, this is Triton"
description: "Triton runs Plasma on Wayland in the live session, adds COSMIC and sway as install options, and brings many installer fixes."
date: 2026-12-30
author: "Bryanpwo"
hero: "../../assets/news/2026/EndeavourOS_Triton__3840x2160.jpg"
heroAlt: ""
heroDecorative: true
---

I promised fireworks before the end of the year in [this post](https://forum.endeavouros.com/t/saying-goodbye-to-2026/83521), here they are!!!

It has been in the pipeline for a while, but the team finally did it. Triton has arrived, and with this release, we have entered a new stage with the EndeavourOS project.

Technically, Triton brings a lot of changes to the ISO and new options to choose from. But we are also saying goodbye to a few DE and WM options.

So, without further ado, let's get into the release notes.

## The Triton release

![The Triton live session: the EndeavourOS Welcome app open over the Triton wallpaper on Plasma.](../../assets/news/2026/Triton_iso.jpg)

Before I go into the details of this release, I have to mention the following:

**The changes described here affect new installs, our Calamares installer, the offline installer, and the Live environment on the ISO only. Running systems don’t have to “upgrade” to Triton; if you update regularly, your system is fine.**

Triton’s live environment and offline installer are shipping with:

- Calamares 26.12.1.6-1
- Firefox 162.0.2-1
- Linux 7.3.11.arch1-2
- Mesa 1:26.3.3-1
- Nvidia-utils 620.85.02-1
- Nvidia-open 620.85.02-8
- Vulkan-nouveau 1:26.3.3-1
- Vulkan-radeon 1:26.3.3-1

## Changes and workarounds

- **The Live environment** - The Live environment now runs Plasma on Wayland, due to the upstream changes KDE brought to the Plasma environment. This change comes with proper autoscaling for VMs and HiDPI screens. At the moment, the keyboard layout doesn't switch automatically, but we have created a layout switcher on the right side of the panel, or you can use the button in our Welcome app to do so.

- **Desktop options removed and new ones added** - With Triton, we have said goodbye to MATE, LXDE and i3.

- **COSMIC** - The COSMIC DE is now an option for installation. The DE gets installed with the COSMIC greeter and eos-settings-cosmic by default.

- **Sway** - Sway now replaces i3 in our options. This WM that runs Wayland has been pre-set by [@joekamprad](https://forum.endeavouros.com/u/joekamprad) and comes ready to use out of the box. It uses greetd and tuigreet for login, and in case Nvidia is used, it automatically adds the Nvidia start option.

- **Budgie** is still left out, as in the last release. On Arch it ships as a Wayland session, which isn't mature yet. It will come back once it works well

- **Plasma** - Plasma is now Wayland only; `plasma-x11-session` is no longer installed. It also comes with Plasma login manager by default instead of SDDM.

- **Dark and Light mode** - Dark and light modes now work fully on Plasma, GNOME and COSMIC, and the wallpaper switches along with the mode.

- **Hardinfo2** - This new tool is included in the live session, so you can check your hardware before installing. It is not installed on your system by default.

- **NVIDIA** - The default boot option works for all GPUs. On NVIDIA hardware, it boots the ISO with the open-source driver (nouveau/NVK) and installs the same driver on your system. This fixes boot problems on NVIDIA systems. The NVIDIA boot option, **only for RTX/Turing and newer**, uses the NVIDIA drivers for both the live session and the installed system.

- **Legacy Intel graphics** - The Intel legacy GPU installer is gone; `xf86-video-intel` support is dropped.

- **X11 netinstall group** - The general "X11" netinstall group is gone. Each X11-based desktop (Xfce, Cinnamon, LXQt…) now pulls in the Xorg packages it needs itself. These desktops still use X11 by default.

![Artist’s impression of Triton seen from high above its icy surface, with the distant Sun at upper left and the blue crescent of Neptune.](../../assets/news/2026/eso1015a.jpg)

*Image: ESO/L. Calçada*

## Fixes and improvements

- **Partition alignment fix** - This received several fixes, including correct **4K alignment** for manual partitioning and sector handling when replacing a partition.

- **Mount options** - NVMe and MMC disks are now correctly detected as SSDs.

- **Qt6/Wayland** - Reverted the `createWindowContainer` change, which fixes keyboard input in QML modules (keyboardq/usersq) under pure Wayland. In the live session, Calamares still runs through XWayland.

- **KPMcore fix** - Fixed an issue with the latest KPMcore version.

- **Broadcom Wi-Fi** - Switched from `broadcom-wl` to **`broadcom-wl-dkms`** (plus `dkms`) in the live session and for online and offline installs, because `broadcom-wl` was removed from the Arch repos.

- **Mirror ranking (reflector by country)** - Runs early in `run_before_squashfs.sh`, before any packages are fetched.

- **Keymap fix** - The keyboard layout you choose is now also synced to `/etc/vconsole.conf`, which fixes wrong keymaps on the installed system.

## Known issues (Live session in virtual machines)

These only affect the Wayland live session when it runs inside a virtual machine.

- **QEMU/SPICE** - Copying from guest to host does not work, and drag-and-drop is not available.

- **VMware (open-vm-tools)** - Clipboard sync is unreliable, and drag-and-drop is not available.

- **VirtualBox** - No clipboard sync and no drag-and-drop.

As you can read, the dev team have moved mountains for this release, and despite a real-world workload, they have managed to create this release to run smoothly.

[You can download and/or seed the ISO over here.](/download/)
