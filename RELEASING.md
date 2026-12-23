# Publicar en npm

## Antes de la primera versión

1. `npm install` y sube el `package-lock.json` que genera: CI lo necesita.
2. Prueba `example/App.tsx` en un iPhone y un Android reales.

## Primera versión (manual, una sola vez)

npm necesita que el paquete exista antes de configurar Trusted Publishing.

```sh
npm login
npm publish --access public --provenance=false
```

Después, en npmjs.com → paquete → Settings → Trusted Publisher → GitHub Actions:

- Repositorio: `uppy19d0/react-native-dominican-republic-map`
- Workflow: `publish.yml`

## Versiones siguientes

1. Añade la entrada en `CHANGELOG.md` y haz commit.
2. `npm version patch` (o `minor`).
3. `git push --follow-tags`.

`publish.yml` repite las pruebas y publica con OIDC y provenance, sin tokens guardados.
