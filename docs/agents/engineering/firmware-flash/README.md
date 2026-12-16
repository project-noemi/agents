# Firmware Flash Agent — setup and demo guide

Companion guide for [`agents/engineering/firmware-flash.md`](../../../../agents/engineering/firmware-flash.md).

## What it does
Builds an Arduino sketch for an ESP32 board, uploads it (USB or OTA) after the owner's confirmation, and verifies the running device. It was developed as the final project of the NoeMI practical agent-development workshop (PTE MIK).

## Prerequisites
- A computer with [arduino-cli](https://arduino.github.io/arduino-cli/) and the ESP32 core: `arduino-cli core install esp32:esp32`
- One ESP32 board (S3, C6 or C3) and a USB cable; for OTA, a private Wi-Fi network
- A local, git-ignored `secrets.h` with Wi-Fi/OTA credentials (never commit it; see [secure secret management](../../../tool-usages/secure-secret-management.md))

## Try it
1. Read-only check: `arduino-cli board list`
2. Ask the agent for a small change, for example "blink the LED" or "play a short tune on the piezo speaker on pin X".
3. The agent builds, shows board + hash, and asks for confirmation.
4. After you confirm, it uploads (USB the first time, OTA afterwards) and checks the device status.

## Limits
- Never flashes without the owner's confirmation; never prints secrets.
- Demo actuators are limited to an allow-list (LED, piezo speaker) on pins the owner names.
- Not for mains-connected loads. Some lab circuits are not isolated: keep USB unplugged while they are connected to mains.
- Validation: `node scripts/generate_all.js` and `npm run validate` (see CONTRIBUTING.md).
