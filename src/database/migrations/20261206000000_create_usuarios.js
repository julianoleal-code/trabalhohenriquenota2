/**
 * Migration Knex para criação da tabela usuarios.
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  const exists = await knex.schema.hasTable('usuarios');
  if (!exists) {
    await knex.schema.createTable('usuarios', (table) => {
      table.increments('id').primary();
      table.string('nome', 100).notNullable();
      table.string('email', 150).notNullable().unique();
      table.string('senha', 100).notNullable();
      table.integer('level').notNullable().defaultTo(1);
    });
  }
};

/**
 * Reversão da migration.
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('usuarios');
};
