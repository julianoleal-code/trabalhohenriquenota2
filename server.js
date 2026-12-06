require('dotenv').config();
const express = require('express');
const cors = require('cors');
const routes = require('./src/routes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Rota informativa raiz
app.get('/', (req, res) => {
  res.status(200).json({
    mensagem: 'API REST de Gerenciamento de Veículos ativa.',
    rotas: {
      publicas: ['POST /usuarios', 'POST /login', 'GET /veiculos', 'GET /veiculos/:id'],
      protegidas: ['POST /veiculos', 'PUT /veiculos/:id', 'DELETE /veiculos/:id'],
    },
  });
});

// Rotas da API
app.use(routes);

// Tratamento para JSON malformado no corpo da requisição
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      erro: 'JSON inválido no corpo da requisição.',
    });
  }
  return next(err);
});

// Tratamento para rotas inexistentes
app.use((req, res) => {
  res.status(404).json({
    erro: 'Rota não encontrada.',
  });
});

// Tratamento global de erros inesperados
app.use((err, req, res, next) => {
  console.error('Erro interno:', err);
  res.status(500).json({
    erro: 'Erro interno no servidor.',
  });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
