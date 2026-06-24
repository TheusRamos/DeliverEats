# DeliverEats — correção visual + SQLite real no Cordova

## O que foi corrigido

1. **Perfil bugado no celular**
   - O cabeçalho do perfil estava encolhendo dentro da tela flexível do Cordova.
   - Foi aplicado `flex-shrink: 0`, altura mínima e ajustes responsivos para telas menores.
   - O avatar com iniciais agora fica inteiro e as informações não entram por baixo da seção seguinte.

2. **SQLite local**
   - Antes o app usava IndexedDB como simulação de banco local.
   - Agora o app usa **SQLite real no Cordova** com o plugin `cordova-sqlite-storage`.
   - No navegador, ele ainda usa IndexedDB como fallback para permitir testes pelo Live Server.

3. **Acompanhamento sem mapa pago**
   - A área de mapa foi mantida fora do app.
   - O lugar foi substituído por previsão aproximada + botão de WhatsApp.

## Estrutura

```txt
delivereats_cordova_visual_v3_fix/
├── config.xml
├── package.json
└── www/
    ├── index.html
    ├── css/style.css
    └── js/
        ├── app.js
        ├── auth.js
        ├── cart.js
        ├── firebase-config.js
        ├── local-db.js
        ├── orders.js
        ├── profile.js
        ├── state.js
        └── ui.js
```

## Como aplicar no seu projeto Cordova

Substitua os arquivos do seu projeto pelos arquivos desta pasta.

Depois rode:

```bash
cordova platform rm android
cordova plugin add cordova-sqlite-storage
cordova plugin add cordova-plugin-inappbrowser
cordova platform add android
cordova build android
```

Se você usar `npm install`, os plugins também estão declarados no `package.json` e no `config.xml`.

## Observação importante

O app só usa SQLite real dentro do APK Cordova, porque o SQLite depende do plugin nativo.
Ao abrir pelo navegador, ele cai automaticamente para IndexedDB, que é apenas um fallback de teste.
