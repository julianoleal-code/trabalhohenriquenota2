const { Router } = require('express');
const veiculosController = require('./controllers/veiculosController');
const usuariosController = require('./controllers/usuariosController');
const auth = require('./middlewares/auth');

const routes = Router();

// Rotas públicas de usuários e autenticação
routes.post('/usuarios', usuariosController.createUser);
routes.post('/login', usuariosController.authUser);

// Rotas públicas de consulta de veículos
routes.get('/veiculos', veiculosController.listar);
routes.get('/veiculos/:id', veiculosController.buscarPorId);

// Rotas protegidas por token JWT
routes.post('/veiculos', auth, veiculosController.criar);
routes.put('/veiculos/:id', auth, veiculosController.atualizar);
routes.delete('/veiculos/:id', auth, veiculosController.remover);

module.exports = routes;
