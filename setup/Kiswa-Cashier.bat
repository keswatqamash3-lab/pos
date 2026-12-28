@echo off
rem Kiswa Qmash cashier: creates a desktop shortcut that prints receipts directly to the default printer.
setlocal
set "URL=https://keswatqamash3-lab.github.io/pos/?kp=1"
set "BR=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%BR%" set "BR=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%BR%" set "BR=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%BR%" set "BR=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%BR%" (
  echo Microsoft Edge or Google Chrome was not found on this computer.
  pause
  exit /b 1
)
set "DATA=%LOCALAPPDATA%\KiswaCashier"
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\Kiswa Cashier.lnk'); $s.TargetPath=$env:BR; $s.Arguments='--kiosk-printing --no-first-run --no-default-browser-check --start-maximized --user-data-dir=\"'+$env:DATA+'\" --app='+$env:URL; $s.IconLocation=$env:SystemRoot+'\System32\shell32.dll,16'; $s.Save()"
if errorlevel 1 (
  echo Could not create the desktop shortcut.
  pause
  exit /b 1
)
rem Makes the PP200 receipt printer the default one, when this computer has it.
powershell -NoProfile -Command "$p=Get-CimInstance Win32_Printer | Where-Object { $_.Name -like 'PP200*' } | Select-Object -First 1; if($p){ Set-ItemProperty 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Windows' LegacyDefaultPrinterMode 1 -Type DWord; Invoke-CimMethod -InputObject $p -MethodName SetDefaultPrinter | Out-Null; Write-Host ('Default printer: '+$p.Name) } else { Write-Host 'Set your receipt printer as the default printer in Windows settings.' }"
echo.
echo Done. Open "Kiswa Cashier" from the desktop.
start "" "%BR%" --kiosk-printing --no-first-run --no-default-browser-check --start-maximized --user-data-dir="%DATA%" --app="%URL%"
timeout /t 6 >nul
