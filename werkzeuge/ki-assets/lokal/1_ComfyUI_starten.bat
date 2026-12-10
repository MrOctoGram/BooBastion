@echo off
rem Startet die lokale Bild-KI (ComfyUI). Fenster offen lassen, solange Bilder erzeugt werden.
cd /d C:\BooBastionAI\ComfyUI_windows_portable
python_embeded\python.exe -s ComfyUI\main.py --windows-standalone-build --disable-auto-launch
