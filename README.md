# API Links (Express + MySQL)

Modelo `links`: `status` (boolean), `link_img` (text), `link` (text).
La tabla se crea sola al arrancar. La imagen se guarda en `UPLOAD_DIR` y se sirve en `/uploads/...`.

## Local
    cp .env.example .env     # editar valores
    npm install
    npm run dev

## Docker
    docker compose up -d --build

## Endpoints
| Método | Ruta | Auth | Body |
|---|---|---|---|
| POST | /api/auth/login | no | JSON `{username, password}` |
| GET | /api/links[?status=true] | no | |
| GET | /api/links/:id | no | |
| POST | /api/links | Bearer | multipart: `image`, `link`, `status` |
| PUT | /api/links/:id | Bearer | multipart: `image`(opc), `link`, `status` |
| DELETE | /api/links/:id | Bearer | |
| GET | /health | no | |

## Ejemplo
    TOKEN=$(curl -s -X POST localhost:3000/api/auth/login \
      -H 'Content-Type: application/json' \
      -d '{"username":"admin","password":"tu_clave"}' | jq -r .token)

    curl -X POST localhost:3000/api/links \
      -H "Authorization: Bearer $TOKEN" \
      -F image=@foto.jpg -F link=https://ejemplo.com -F status=true

## Jenkins
Credenciales necesarias: `registry-creds` (user/pass), `deploy-ssh-key` (SSH), `api-links-env` (Secret file con tu .env de producción).
Requiere Docker en el agente y plugin SSH Agent. Deploy solo en rama `main`.
