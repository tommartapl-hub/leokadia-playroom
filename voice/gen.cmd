@echo off
rem Runs voice\gen.py in the voice environment (there is no "python" on this PC's PATH).
rem   voice\gen --voice marta-pl --voice tom-en
"%~dp0.venv\Scripts\python.exe" -W ignore "%~dp0gen.py" %*
