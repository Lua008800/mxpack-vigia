# mxpack-vigia

Vigia externo do app MXPack. A cada 5 minutos o GitHub Actions confere o app e manda e-mail quando ele cai
(depois de 2 falhas seguidas) e quando volta. Nao guarda segredos no codigo: os dados do SMTP ficam nos
segredos do repositorio (EMAIL_HOST, EMAIL_PORT, EMAIL_SECURE, EMAIL_USER, EMAIL_PASSWORD, MONITOR_EMAIL).

Teste manual: `node vigia.js --testar` (com as variaveis definidas) ou rode o workflow "Vigia" pela aba Actions.
