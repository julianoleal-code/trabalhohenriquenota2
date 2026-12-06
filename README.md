# API REST de Gerenciamento de Veículos

Backend desenvolvido em **Node.js**, **Express** e **Knex** para gerenciamento de veículos de uma montadora em banco **PostgreSQL (Neon)**, com autenticação de usuários via **bcrypt** e **JWT (JSON Web Token)** para proteção das rotas de alteração de dados.

---

## Tecnologias utilizadas

| Tecnologia | Finalidade |
| --- | --- |
| Node.js | Ambiente de execução JavaScript no servidor |
| Express | Framework HTTP e roteamento da API REST |
| Knex | Query builder e migrations para comunicação segura com o banco de dados |
| PostgreSQL (Neon) | Banco de dados relacional |
| pg | Driver PostgreSQL para Node.js |
| bcrypt | Geração de hash de senhas (`salt = 10`) e comparação segura no login |
| jsonwebtoken | Emissão (`jwt.sign`) e validação (`jwt.verify`) de tokens JWT |
| dotenv | Carregamento de variáveis de ambiente |
| cors | Habilitação de CORS na API |
| nodemon | Reinicialização automática do servidor em desenvolvimento |

---

## Estrutura do projeto

```text
.
├── src/
│   ├── controllers/
│   │   ├── usuariosController.js   # Cadastro (createUser) e login (authUser) com bcrypt + JWT
│   │   └── veiculosController.js   # CRUD de veículos, validações e tratamento de erros
│   ├── database/
│   │   ├── migrations/
│   │   │   └── 20261206000000_create_usuarios.js  # Migration Knex da tabela usuarios
│   │   └── db.js                   # Instância configurada do Knex
│   ├── middlewares/
│   │   └── auth.js                 # Middleware de validação do token JWT (Bearer)
│   ├── repositories/
│   │   ├── usuariosRepository.js   # Acesso a dados da tabela usuarios com Knex
│   │   └── veiculosRepository.js   # Acesso a dados da tabela veiculos com Knex
│   └── routes.js                   # Definição das rotas públicas e protegidas
├── .env.example                    # Modelo de variáveis de ambiente (sem dados sensíveis)
├── .gitignore                      # Ignora node_modules e .env
├── knexfile.js                     # Configuração do Knex com client 'pg', SSL e migrations
├── package.json                    # Dependências e scripts (start e dev)
├── README.md                       # Documentação do projeto e dos testes
└── server.js                       # Ponto de entrada do servidor Express
```

---

## Configuração e execução

### 1. Pré-requisitos
- Node.js (v18 ou superior)
- npm

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto com base no [.env.example](.env.example):

```env
DATABASE_URL='postgresql://usuario:senha@host-neon.aws.neon.tech/banco?sslmode=require&channel_binding=require'
JWT_SECRET='coloque-aqui-um-segredo-longo-e-dificil-de-adivinhar'
JWT_EXPIRES_IN=1h
PORT=3000
```

> **Atenção:** O arquivo `.env` contém credenciais sensíveis e o segredo do JWT. Ele está listado no `.gitignore` e nunca deve ser enviado ao repositório Git.

### 4. Criar tabela `usuarios` (opcional caso ainda não exista no banco)

Você pode rodar a migration via Knex:

```bash
npx knex migrate:latest
```

### 5. Executar o servidor

Modo desenvolvimento (com recarregamento automático via `nodemon`):

```bash
npm run dev
```

Modo produção:

```bash
npm start
```

Por padrão, o servidor estará disponível em `http://localhost:3000`.

---

## Tabela de rotas (públicas e protegidas)

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `POST` | `/usuarios` | Público | Cadastra um novo usuário com senha criptografada (`bcrypt`) |
| `POST` | `/login` | Público | Valida e-mail e senha e devolve um token JWT |
| `GET` | `/veiculos` | Público | Lista todos os veículos cadastrados |
| `GET` | `/veiculos/:id` | Público | Retorna um veículo específico pelo `id` |
| `POST` | `/veiculos` | **Protegido (JWT)** | Cadastra um novo veículo |
| `PUT` | `/veiculos/:id` | **Protegido (JWT)** | Atualiza os dados de um veículo existente |
| `DELETE` | `/veiculos/:id` | **Protegido (JWT)** | Remove um veículo pelo `id` |

Nas rotas protegidas, envie o token obtido no login através do cabeçalho HTTP:

```http
Authorization: Bearer <seu_token_jwt>
```

---

## Estrutura das tabelas

### Tabela `usuarios`

| Coluna | Tipo | Obrigatório | Observações |
| --- | --- | --- | --- |
| `id` | `SERIAL` | Sim (PK) | Gerado automaticamente |
| `nome` | `VARCHAR(100)` | Sim | Nome do usuário |
| `email` | `VARCHAR(150)` | Sim (UNIQUE) | E-mail único do usuário |
| `senha` | `VARCHAR(100)` | Sim | Armazena somente o hash bcrypt (60 caracteres) |
| `level` | `INT` | Sim | Perfil: `1` = usuário comum (padrão), `2` = administrador |

### Tabela `veiculos`

| Coluna | Tipo | Obrigatório | Observações |
| --- | --- | --- | --- |
| `id` | `SERIAL` | Sim (PK) | Gerado automaticamente |
| `modelo` | `VARCHAR(100)` | Sim | Nome/modelo do veículo |
| `tipo_propulsao` | `tipo_propulsao_enum` | Sim | Valores válidos: `hibrido`, `eletrico` |
| `ano_modelo` | `SMALLINT` | Sim | Ano do modelo (ex.: `2026`) |
| `autonomia_km` | `INT` | Não | Opcional (aceita `null`) |
| `capacidade_bateria_kwh` | `DECIMAL(6,2)` | Não | Opcional (aceita `null`) |
| `preco_base` | `DECIMAL(10,2)` | Sim | Preço base positivo |
| `status_producao` | `status_producao_enum` | Sim | Valores válidos: `em_producao`, `descontinuado` (padrão: `em_producao`) |

---

## Detalhamento das rotas

### `POST /usuarios` (Público)
Cadastra um usuário com senha criptografada via `bcrypt.hash(senha, 10)`. O campo `level` é opcional (padrão `1`). A senha e o hash nunca são devolvidos na resposta.

- **Corpo da requisição (JSON)**:
```json
{
  "nome": "Maria Silva",
  "email": "maria@email.com",
  "senha": "123456"
}
```
- **Resposta `201 Created`**:
```json
{
  "id": 1,
  "nome": "Maria Silva",
  "email": "maria@email.com",
  "level": 1
}
```
- **Erros**:
  - `400 Bad Request`: campos obrigatórios ausentes, e-mail inválido, senha com menos de 6 caracteres ou `level` inválido.
  - `409 Conflict`: e-mail já cadastrado.

---

### `POST /login` (Público)
Valida credenciais com `bcrypt.compare` e retorna um token JWT assinado com `JWT_SECRET` contendo `{ id, nome, level }` e expiração definida em `JWT_EXPIRES_IN`.

- **Corpo da requisição (JSON)**:
```json
{
  "email": "maria@email.com",
  "senha": "123456"
}
```
- **Resposta `200 OK`**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "mensagem": "Autenticação realizada com sucesso"
}
```
- **Erros**:
  - `400 Bad Request`: `email` ou `senha` não informados.
  - `401 Unauthorized`: `{ "erro": "Credenciais inválidas" }` (mesma resposta tanto para e-mail inexistente quanto para senha incorreta).

---

### `GET /veiculos` e `GET /veiculos/:id` (Públicos)
- `GET /veiculos`: retorna `200 OK` com array JSON de todos os veículos.
- `GET /veiculos/:id`: retorna `200 OK` com o veículo encontrado, `400 Bad Request` para ID inválido ou `404 Not Found` se não existir.

---

### `POST /veiculos` (Protegido)
Requer cabeçalho `Authorization: Bearer <token>`.

- **Corpo da requisição (JSON)**:
```json
{
  "modelo": "Volvo EX30",
  "tipo_propulsao": "eletrico",
  "ano_modelo": 2026,
  "autonomia_km": 476,
  "capacidade_bateria_kwh": 69.00,
  "preco_base": 229950.00,
  "status_producao": "em_producao"
}
```
- **Respostas**: `201 Created` (com o veículo criado), `400 Bad Request` (validação), `401 Unauthorized` (token ausente/inválido/expirado).

---

### `PUT /veiculos/:id` (Protegido)
Requer cabeçalho `Authorization: Bearer <token>`.

- **Respostas**: `200 OK` (registro atualizado), `400 Bad Request` (ID ou dados inválidos), `401 Unauthorized` (token ausente/inválido/expirado), `404 Not Found` (veículo não encontrado).

---

### `DELETE /veiculos/:id` (Protegido)
Requer cabeçalho `Authorization: Bearer <token>`.

- **Respostas**: `200 OK` (mensagem de confirmação), `400 Bad Request` (ID inválido), `401 Unauthorized` (token ausente/inválido/expirado), `404 Not Found` (veículo não encontrado).

---

## Documentação dos testes realizados

Todos os endpoints públicos e protegidos foram testados em cenários de **sucesso** e **erro** contra o servidor local conectado ao PostgreSQL (Neon). Os registros temporários criados nos testes foram removidos ao final para preservar os dados existentes no banco.

### Testes de autenticação e usuários (Etapa 2)

| # | Método e Rota | Cenário Testado | Status Esperado | Resultado |
| --- | --- | --- | --- | --- |
| 1 | `POST /usuarios` | Cadastro com dados inválidos (nome ausente, e-mail inválido, senha < 6 caracteres) | `400 Bad Request` | Aprovado |
| 2 | `POST /usuarios` | Cadastro válido omitindo `level` (retorna `level: 1` e **nunca** devolve senha/hash) | `201 Created` | Aprovado |
| 3 | Banco (`usuarios`) | Verificação direta de que a senha foi persistida como hash `bcrypt` de 60 caracteres (`$2b$10$...`) | Hash válido | Aprovado |
| 4 | `POST /usuarios` | Cadastro com e-mail já existente | `409 Conflict` | Aprovado |
| 5 | `POST /login` | Tentativa de login sem informar `senha` | `400 Bad Request` | Aprovado |
| 6 | `POST /login` | Login com e-mail inexistente | `401 Unauthorized` (`Credenciais inválidas`) | Aprovado |
| 7 | `POST /login` | Login com senha incorreta (mesma mensagem de erro do cenário anterior) | `401 Unauthorized` (`Credenciais inválidas`) | Aprovado |
| 8 | `POST /login` | Login válido retornando token JWT com payload `{ id, nome, level }` e expiração `exp` | `200 OK` | Aprovado |

### Testes de proteção de rotas e CRUD de veículos (Etapas 1 e 2)

| # | Método e Rota | Cenário Testado | Status Esperado | Resultado |
| --- | --- | --- | --- | --- |
| 9 | `GET /veiculos` | Listagem geral **sem token** (rota pública) | `200 OK` | Aprovado |
| 10 | `GET /veiculos/:id` | Consulta por ID existente **sem token** (rota pública) | `200 OK` | Aprovado |
| 11 | `GET /veiculos/:id` | Consulta por ID inexistente (`99999999`) e ID inválido (`abc`) | `404` / `400` | Aprovado |
| 12 | `POST /veiculos` | Tentativa **sem cabeçalho `Authorization`** | `401 Unauthorized` (`Token não informado`) | Aprovado |
| 13 | `POST /veiculos` | Tentativa com cabeçalho fora do formato `Bearer <token>` | `401 Unauthorized` (`Token não informado`) | Aprovado |
| 14 | `POST /veiculos` | Tentativa com token adulterado/inválido | `401 Unauthorized` (`Token inválido ou expirado`) | Aprovado |
| 15 | `POST /veiculos` | Tentativa com token expirado | `401 Unauthorized` (`Token inválido ou expirado`) | Aprovado |
| 16 | `PUT /veiculos/:id` | Tentativa de atualização **sem token** | `401 Unauthorized` (`Token não informado`) | Aprovado |
| 17 | `DELETE /veiculos/:id` | Tentativa de exclusão **sem token** | `401 Unauthorized` (`Token não informado`) | Aprovado |
| 18 | `POST /veiculos` | Cadastro com token válido (e default `'em_producao'`) | `201 Created` | Aprovado |
| 19 | `POST /veiculos` | Cadastro com token válido e dados inválidos / JSON malformado | `400 Bad Request` | Aprovado |
| 20 | `PUT /veiculos/:id` | Atualização com token válido em ID existente e em ID inexistente | `200 OK` / `404 Not Found` | Aprovado |
| 21 | `DELETE /veiculos/:id` | Exclusão com token válido em ID existente e em ID inexistente | `200 OK` / `404 Not Found` | Aprovado |

### Exemplos de testes via `curl`

```bash
# 1. Cadastrar usuário (público)
curl -i -X POST http://localhost:3000/usuarios \
  -H "Content-Type: application/json" \
  -d '{"nome":"Maria Silva","email":"maria@email.com","senha":"123456"}'

# 2. Realizar login e obter token JWT (público)
curl -i -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"email":"maria@email.com","senha":"123456"}'

# 3. Listar veículos sem token (público)
curl -i http://localhost:3000/veiculos

# 4. Cadastrar veículo com token JWT (protegido)
curl -i -X POST http://localhost:3000/veiculos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN_AQUI" \
  -d '{"modelo":"Volvo EX30","tipo_propulsao":"eletrico","ano_modelo":2026,"autonomia_km":476,"capacidade_bateria_kwh":69.00,"preco_base":229950.00}'

# 5. Atualizar veículo com token JWT (protegido)
curl -i -X PUT http://localhost:3000/veiculos/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN_AQUI" \
  -d '{"preco_base":239950.00,"status_producao":"descontinuado"}'

# 6. Remover veículo com token JWT (protegido)
curl -i -X DELETE http://localhost:3000/veiculos/1 \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"
```
