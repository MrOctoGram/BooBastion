@echo off
rem Erzeugt alle Assets aus assets.json. Optional: Filter als Parameter, z.B. 2_Bilder_erzeugen.bat graefin
cd /d %~dp0
C:\BooBastionAI\ComfyUI_windows_portable\python_embeded\python.exe generate.py assets.json %1
pause
