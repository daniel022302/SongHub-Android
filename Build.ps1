$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\..\..\work"
function Check-Exit { if($LASTEXITCODE -ne 0){throw "Build step failed $LASTEXITCODE"} }
$env:JAVA_HOME=(Get-ChildItem kit/jdk* -Directory)[0].FullName
$env:Path="$env:JAVA_HOME\bin;$env:Path"
$tools='kit\android-14'
$android='kit\android-34-ext12\android.jar'
if((Get-FileHash songhub.apk).Hash -ne 'A5CEDDBA123040ADD8D44328021174BB2C481544C774442913E0CFA57839A5EB'){throw 'Wrong base APK'}
.\node.exe "$PSScriptRoot\patch.cjs"
Check-Exit
New-Item -ItemType Directory -Force roomclasses,roomdex | Out-Null
New-Item -ItemType Directory -Force compileonly | Out-Null
javac --release 8 -d compileonly "$PSScriptRoot\WebSocket.java"
Check-Exit
javac -source 8 -target 8 -classpath "$android;compileonly" -d roomclasses "$PSScriptRoot\Room.java" "$PSScriptRoot\VideoSearch.java"
Check-Exit
jar cf room.jar -C roomclasses .
Check-Exit
& "$tools\d8.bat" --min-api 23 --lib $android --classpath compileonly --output roomdex room.jar
Check-Exit
java -jar kit/apktool_3.0.3.jar b editable -o unsigned.apk
Check-Exit
Copy-Item roomdex\classes.dex roomdex\classes2.dex -Force
java "$PSScriptRoot\Preserve.java"
Check-Exit
& "$tools\zipalign.exe" -f -p 4 preserved.apk aligned.apk
Check-Exit
if(!(Test-Path local-test.jks)){
 $env:LOCAL_APK_PASSWORD=[guid]::NewGuid().ToString('N')
 [IO.File]::WriteAllText("$pwd\test-pass.txt",$env:LOCAL_APK_PASSWORD)
 keytool -genkeypair -alias edits -keyalg RSA -keysize 2048 -validity 3650 -storepass:env LOCAL_APK_PASSWORD -keystore local-test.jks -dname 'CN=Local SongHub test build'
 Check-Exit
}
$out='../outputs/SongHub-5.23.67-local-test.apk'
& "$tools\apksigner.bat" sign --v4-signing-enabled false --ks local-test.jks --ks-pass file:test-pass.txt --out $out aligned.apk
Check-Exit
& "$tools\apksigner.bat" verify --verbose --print-certs $out
Check-Exit
& "$tools\zipalign.exe" -c -p 4 $out
Check-Exit

java "$PSScriptRoot\Preserve.java" $out
Check-Exit


