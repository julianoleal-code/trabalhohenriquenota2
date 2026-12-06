const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const usuariosRepository = require('../repositories/usuariosRepository');

const SALT_ROUNDS = 10;
const LEVELS_VALIDOS = [1, 2];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function createUser(req, res) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({
      erro: 'Corpo da requisição deve ser um objeto JSON válido.',
    });
  }

  const erros = [];

  // nome (VARCHAR(100) NOT NULL)
  if (typeof body.nome !== 'string' || body.nome.trim().length === 0) {
    erros.push('O campo "nome" é obrigatório e deve ser uma string não vazia.');
  } else if (body.nome.trim().length > 100) {
    erros.push('O campo "nome" deve ter no máximo 100 caracteres.');
  }

  // email (VARCHAR(150) NOT NULL UNIQUE)
  if (typeof body.email !== 'string' || body.email.trim().length === 0) {
    erros.push('O campo "email" é obrigatório.');
  } else if (body.email.trim().length > 150) {
    erros.push('O campo "email" deve ter no máximo 150 caracteres.');
  } else if (!EMAIL_REGEX.test(body.email.trim())) {
    erros.push('O campo "email" deve conter um endereço de e-mail válido.');
  }

  // senha (mínimo 6 caracteres)
  if (typeof body.senha !== 'string' || body.senha.length < 6) {
    erros.push('O campo "senha" é obrigatório e deve ter no mínimo 6 caracteres.');
  }

  // level (opcional, padrão 1; valores 1 = usuário comum, 2 = administrador)
  let level;
  if (body.level !== undefined) {
    const parsedLevel = Number(body.level);
    if (
      typeof body.level === 'boolean' ||
      body.level === null ||
      body.level === '' ||
      !Number.isInteger(parsedLevel) ||
      !LEVELS_VALIDOS.includes(parsedLevel)
    ) {
      erros.push('O campo "level" deve ser 1 (usuário comum) ou 2 (administrador).');
    } else {
      level = parsedLevel;
    }
  }

  if (erros.length > 0) {
    return res.status(400).json({
      erro: 'Falha na validação dos dados do usuário.',
      detalhes: erros,
    });
  }

  const nome = body.nome.trim();
  const email = body.email.trim().toLowerCase();

  try {
    const usuarioExistente = await usuariosRepository.findByEmail(email);
    if (usuarioExistente) {
      return res.status(409).json({
        erro: 'E-mail já cadastrado.',
      });
    }

    const senhaHash = await bcrypt.hash(body.senha, SALT_ROUNDS);
    const dadosUsuario = {
      nome,
      email,
      senha: senhaHash,
      ...(level !== undefined ? { level } : {}),
    };

    const usuarioCriado = await usuariosRepository.create(dadosUsuario);
    return res.status(201).json(usuarioCriado);
  } catch (err) {
    if (err && err.code === '23505') {
      return res.status(409).json({
        erro: 'E-mail já cadastrado.',
      });
    }
    console.error('Erro ao cadastrar usuário:', err);
    return res.status(500).json({
      erro: 'Erro interno ao cadastrar usuário.',
    });
  }
}

async function authUser(req, res) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({
      erro: 'Corpo da requisição deve ser um objeto JSON válido.',
    });
  }

  const { email, senha } = body;
  if (
    typeof email !== 'string' ||
    email.trim().length === 0 ||
    typeof senha !== 'string' ||
    senha.length === 0
  ) {
    return res.status(400).json({
      erro: 'Os campos "email" e "senha" são obrigatórios.',
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error('Variável de ambiente JWT_SECRET não configurada.');
    return res.status(500).json({
      erro: 'Erro de configuração de autenticação no servidor.',
    });
  }

  try {
    const emailNormalizado = email.trim().toLowerCase();
    const usuario = await usuariosRepository.findByEmail(emailNormalizado);

    if (!usuario) {
      return res.status(401).json({
        erro: 'Credenciais inválidas',
      });
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) {
      return res.status(401).json({
        erro: 'Credenciais inválidas',
      });
    }

    const payload = {
      id: usuario.id,
      nome: usuario.nome,
      level: usuario.level,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h',
    });

    return res.status(200).json({
      token,
      mensagem: 'Autenticação realizada com sucesso',
    });
  } catch (err) {
    console.error('Erro ao autenticar usuário:', err);
    return res.status(500).json({
      erro: 'Erro interno ao realizar autenticação.',
    });
  }
}

module.exports = {
  createUser,
  authUser,
};
