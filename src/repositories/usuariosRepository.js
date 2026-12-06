const db = require('../database/db');

const TABELA = 'usuarios';

async function findByEmail(email) {
  return db(TABELA).select('*').where({ email }).first();
}

async function create(usuario) {
  const [criado] = await db(TABELA)
    .insert(usuario)
    .returning(['id', 'nome', 'email', 'level']);
  return criado;
}

module.exports = {
  findByEmail,
  create,
};
