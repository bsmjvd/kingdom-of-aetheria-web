@echo off
cd /d "%~dp0"
start "" "%~dp0Package\Windows\Aetheria.exe" -windowed -ResX=1920 -ResY=1080 -NoScreenMessages -nosplash
