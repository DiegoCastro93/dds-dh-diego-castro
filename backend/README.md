# Backend · API de gestión de hoteles

API REST en **Laravel 13** (PHP 8.4) con **PostgreSQL 18**, que corre en **DDEV** (proyecto `decameron-api`, https://decameron-api.ddev.site/api/v1).

La guía completa de instalación, la arquitectura y las decisiones están en el [README principal](../README.md); la referencia de endpoints, en [`docs/api.md`](../docs/api.md).

## Puesta en marcha rápida

```bash
cp .env.example .env
ddev start
ddev composer install
ddev artisan key:generate
ddev artisan migrate --seed
```

## Comandos

Todo pasa por DDEV; no se usan `php` ni `composer` directos.

```bash
ddev artisan test                 # tests de feature contra la base PostgreSQL "testing"
ddev exec vendor/bin/pint         # formato del código
ddev artisan migrate:fresh --seed # reiniciar la base con catálogos y hotel de ejemplo
ddev psql                         # consola de PostgreSQL
```

## Dónde está cada cosa

| Carpeta | Contenido |
|---|---|
| `routes/api.php` | Rutas `/api/v1` |
| `app/Http/Controllers/Api/V1/` | Controladores delgados |
| `app/Http/Requests/` | Validación de entrada (`FormRequest`) |
| `app/Rules/` | Reglas de negocio reutilizables |
| `app/Contracts/`, `app/Services/` | Interfaces y servicios con la lógica de negocio |
| `app/Providers/DomainServiceProvider.php` | Registro interfaz → servicio |
| `app/Http/Resources/` | Forma de las respuestas JSON |
| `app/Models/` | Modelos Eloquent |
| `database/migrations/`, `database/seeders/` | Esquema con restricciones y datos iniciales |
| `lang/es/` | Mensajes en español |
| `tests/Feature/` | Tests de API, servicios, esquema y seeders |

## Variables de entorno propias

- `FRONTEND_URL`: orígenes permitidos por CORS, separados por coma (por defecto `http://localhost:5173`).
- `APP_LOCALE=es`: mensajes de validación en español.

En producción corre en Laravel Cloud (comandos de build y deploy, y variables, en la sección [Despliegue](../README.md#despliegue) del README principal).
