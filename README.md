# SongHub local edit and laptop test

## Test with a phone
Run Laptop-Hub.cmd from the original workspace on the prepared Windows laptop. Visit http://127.0.0.1:8797/ and scan the QR code with a phone on the same Wi-Fi. The room link changes on server restart. This setup expects a 192.168.1.x home network. Only share the QR with guests you trust. Everyone with the link can control the practice queue. No firewall rules are changed.

Open Catalog, then Duets or YouTube. Use Reserve to add a named MIDI request. Use Start next on the laptop, then tap your name on the phone for timed colours. The laptop simulates MIDI timing without sound or lyrics. YouTube queries go to public search results. The parser can break if page structure changes. Paste a link in Links & requests as a fallback. Select Preview on the laptop or Show on PC from requests and press play in the embed. Embedding restrictions and ads still apply. The selected videos are separate from the MIDI queue. A server restart clears the practice session. The laptop host never sends commands to the Fire TV.

Rehearse.cmd opens an isolated single-browser test at http://127.0.0.1:8796/ instead. The Java service on that port also handles search for the Wi-Fi demo. Audio controls and sound effects are not simulated.

## Android edits
The APK includes the changed SongHub remote, local names, a manual cue timeline per song, 206 duet picks and search by title. The pick list uses catalogue codes and titles. It does not confirm that singer markers exist. Other collaborations are suggestions. Custom category choices are saved in that browser. Search results go only to the requesting device.

Build.ps1 expects the original Windows workspace. It uses separately obtained SongHub 5.23.67, its decoded work/ editable folder, the catalogue, portable Node, JDK 17, Android SDK 34 and Apktool 3.0.3. Preserve.java retains original entries despite Windows case collisions. WebSocket.java is a compile-only interface. The local signing key is not the developer key. Do not uninstall the original on a live Cube. The new APK has only been tested on the laptop and requires Android device testing before deployment.

The repository deliberately excludes third-party binaries, decoded app, media, private signing keys, room links, catalogue and machine-specific test data. Preview.java uses the local org.json test library. QR.java uses ZXing core. Keep the work directory beside outputs on this machine for the launchers.
