const db = require('../database/db');

const TABELA = 'veiculos';

async function findAll() {
  return db(TABELA).select('*').orderBy('id', 'asc');
}

async function findById(id) {
  return db(TABELA).select('*').where({ id }).first();
}

async function create(veiculo) {
  const [criado] = await db(TABELA).insert(veiculo).returning('*');
  return criado;
}

async function update(id, dados) {
  const [atualizado] = await db(TABELA)
    .where({ id })
    .update(dados)
    .returning('*');
  return atualizado;
}

async function remove(id) {
  return db(TABELA).where({ id }).del();
}

module.exports = {
  findAll,
  findById,
  create,
  update,
  remove,
};
