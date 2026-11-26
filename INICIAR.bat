@echo off
chcp 65001 >nul
title Silvia Braga Modas
cd /d "%~dp0"
echo.
echo  ==========================================
echo     SILVIA BRAGA MODAS - iniciando...
echo  ==========================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo  [!] O Node.js nao esta instalado.
  echo      Vou abrir o site para baixar. Instale a versao LTS
  echo      ^(clique em Avancar ate o fim^) e depois abra este arquivo de novo.
  start https://nodejs.org
  pause
  exit /b
)
if not exist node_modules\.instalado-v2 (
  echo  Instalando o sistema ^(1 a 2 minutos^)...
  if exist node_modules rmdir /s /q node_modules
  call npm install --no-audit --no-fund
  if errorlevel 1 ( echo. & echo  [!] Deu erro na instalacao. Tire um print desta tela e mande. & pause & exit /b )
  echo ok> node_modules\.instalado-v2
)
if not exist data\loja.db (
  echo.
  echo  Criando logins e produtos de exemplo...
  echo  ------------------------------------------------------------
  echo   ANOTE AS SENHAS ABAIXO ^(tambem ficam salvas em SENHAS.txt^)
  echo  ------------------------------------------------------------
  call node scripts\setup.js --demo > SENHAS.txt
  type SENHAS.txt
  echo.
)
echo.
echo  Abrindo a LOJA e o PAINEL no navegador...
echo  NAO FECHE ESTA JANELA enquanto estiver usando. Para desligar, feche ela.
echo.
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3000 & start http://localhost:3000/admin.html"
node server.js
pause
