const veiculosRepository = require('../repositories/veiculosRepository');

const TIPOS_PROPULSAO_VALIDOS = ['hibrido', 'eletrico'];
const STATUS_PRODUCAO_VALIDOS = ['em_producao', 'descontinuado'];
const MAX_INT4 = 2147483647;

function parseId(rawId) {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    return null;
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0 || id > MAX_INT4) {
    return null;
  }
  return id;
}

function validarPayload(body, { obrigatorios = true } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { erros: ['Corpo da requisição deve ser um objeto JSON válido.'] };
  }

  const erros = [];
  const dados = {};

  // modelo (VARCHAR(100) NOT NULL)
  if (body.modelo !== undefined) {
    if (typeof body.modelo !== 'string' || body.modelo.trim().length === 0) {
      erros.push('O campo "modelo" deve ser uma string não vazia.');
    } else if (body.modelo.trim().length > 100) {
      erros.push('O campo "modelo" deve ter no máximo 100 caracteres.');
    } else {
      dados.modelo = body.modelo.trim();
    }
  } else if (obrigatorios) {
    erros.push('O campo "modelo" é obrigatório.');
  }

  // tipo_propulsao (tipo_propulsao_enum NOT NULL)
  if (body.tipo_propulsao !== undefined) {
    if (
      typeof body.tipo_propulsao !== 'string' ||
      !TIPOS_PROPULSAO_VALIDOS.includes(body.tipo_propulsao)
    ) {
      erros.push(
        `O campo "tipo_propulsao" deve ser um dos seguintes valores: ${TIPOS_PROPULSAO_VALIDOS.join(', ')}.`
      );
    } else {
      dados.tipo_propulsao = body.tipo_propulsao;
    }
  } else if (obrigatorios) {
    erros.push('O campo "tipo_propulsao" é obrigatório.');
  }

  // ano_modelo (SMALLINT NOT NULL)
  if (body.ano_modelo !== undefined) {
    const ano = Number(body.ano_modelo);
    if (
      typeof body.ano_modelo === 'boolean' ||
      body.ano_modelo === null ||
      body.ano_modelo === '' ||
      !Number.isInteger(ano) ||
      ano < 1900 ||
      ano > 2100
    ) {
      erros.push(
        'O campo "ano_modelo" deve ser um número inteiro válido entre 1900 e 2100.'
      );
    } else {
      dados.ano_modelo = ano;
    }
  } else if (obrigatorios) {
    erros.push('O campo "ano_modelo" é obrigatório.');
  }

  // autonomia_km (INT, opcional/aceita nulo)
  if (body.autonomia_km !== undefined) {
    if (body.autonomia_km === null) {
      dados.autonomia_km = null;
    } else {
      const autonomia = Number(body.autonomia_km);
      if (
        typeof body.autonomia_km === 'boolean' ||
        body.autonomia_km === '' ||
        !Number.isInteger(autonomia) ||
        autonomia <= 0 ||
        autonomia > MAX_INT4
      ) {
        erros.push(
          'O campo "autonomia_km" deve ser um número inteiro positivo ou nulo.'
        );
      } else {
        dados.autonomia_km = autonomia;
      }
    }
  }

  // capacidade_bateria_kwh (DECIMAL(6,2), opcional/aceita nulo)
  if (body.capacidade_bateria_kwh !== undefined) {
    if (body.capacidade_bateria_kwh === null) {
      dados.capacidade_bateria_kwh = null;
    } else {
      const capacidade = Number(body.capacidade_bateria_kwh);
      if (
        typeof body.capacidade_bateria_kwh === 'boolean' ||
        body.capacidade_bateria_kwh === '' ||
        !Number.isFinite(capacidade) ||
        capacidade <= 0 ||
        capacidade >= 10000
      ) {
        erros.push(
          'O campo "capacidade_bateria_kwh" deve ser um número positivo menor que 10000 ou nulo.'
        );
      } else {
        dados.capacidade_bateria_kwh = capacidade;
      }
    }
  }

  // preco_base (DECIMAL(10,2) NOT NULL)
  if (body.preco_base !== undefined) {
    const preco = Number(body.preco_base);
    if (
      typeof body.preco_base === 'boolean' ||
      body.preco_base === null ||
      body.preco_base === '' ||
      !Number.isFinite(preco) ||
      preco <= 0 ||
      preco >= 100000000
    ) {
      erros.push(
        'O campo "preco_base" deve ser um número positivo menor que 100000000.'
      );
    } else {
      dados.preco_base = preco;
    }
  } else if (obrigatorios) {
    erros.push('O campo "preco_base" é obrigatório.');
  }

  // status_producao (status_producao_enum NOT NULL DEFAULT 'em_producao')
  if (body.status_producao !== undefined) {
    if (
      typeof body.status_producao !== 'string' ||
      !STATUS_PRODUCAO_VALIDOS.includes(body.status_producao)
    ) {
      erros.push(
        `O campo "status_producao" deve ser um dos seguintes valores: ${STATUS_PRODUCAO_VALIDOS.join(', ')}.`
      );
    } else {
      dados.status_producao = body.status_producao;
    }
  }

  if (!obrigatorios && Object.keys(dados).length === 0 && erros.length === 0) {
    erros.push('Informe ao menos um campo válido para atualização.');
  }

  return { erros, dados };
}

function tratarErroBanco(err, res) {
  const codigosRequisicaoInvalida = ['22P02', '23502', '22001', '22003'];
  if (err && codigosRequisicaoInvalida.includes(err.code)) {
    return res.status(400).json({
      erro: 'Dados inválidos enviados para o banco de dados.',
      detalhe: err.message,
    });
  }

  console.error('Erro ao acessar o banco de dados:', err);
  return res.status(500).json({
    erro: 'Erro interno ao processar a operação no banco de dados.',
  });
}

async function listar(req, res) {
  try {
    const veiculos = await veiculosRepository.findAll();
    return res.status(200).json(veiculos);
  } catch (err) {
    return tratarErroBanco(err, res);
  }
}

async function buscarPorId(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({
      erro: 'ID inválido. Informe um número inteiro positivo.',
    });
  }

  try {
    const veiculo = await veiculosRepository.findById(id);
    if (!veiculo) {
      return res.status(404).json({
        erro: `Veículo com id ${id} não encontrado.`,
      });
    }
    return res.status(200).json(veiculo);
  } catch (err) {
    return tratarErroBanco(err, res);
  }
}

async function criar(req, res) {
  const { erros, dados } = validarPayload(req.body, { obrigatorios: true });
  if (erros.length > 0) {
    return res.status(400).json({
      erro: 'Falha na validação dos dados do veículo.',
      detalhes: erros,
    });
  }

  try {
    const veiculoCriado = await veiculosRepository.create(dados);
    return res.status(201).json(veiculoCriado);
  } catch (err) {
    return tratarErroBanco(err, res);
  }
}

async function atualizar(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({
      erro: 'ID inválido. Informe um número inteiro positivo.',
    });
  }

  const { erros, dados } = validarPayload(req.body, { obrigatorios: false });
  if (erros.length > 0) {
    return res.status(400).json({
      erro: 'Falha na validação dos dados do veículo.',
      detalhes: erros,
    });
  }

  try {
    const veiculoAtualizado = await veiculosRepository.update(id, dados);
    if (!veiculoAtualizado) {
      return res.status(404).json({
        erro: `Veículo com id ${id} não encontrado.`,
      });
    }
    return res.status(200).json(veiculoAtualizado);
  } catch (err) {
    return tratarErroBanco(err, res);
  }
}

async function remover(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({
      erro: 'ID inválido. Informe um número inteiro positivo.',
    });
  }

  try {
    const removidos = await veiculosRepository.remove(id);
    if (!removidos) {
      return res.status(404).json({
        erro: `Veículo com id ${id} não encontrado.`,
      });
    }
    return res.status(200).json({
      mensagem: `Veículo com id ${id} removido com sucesso.`,
    });
  } catch (err) {
    return tratarErroBanco(err, res);
  }
}

module.exports = {
  listar,
  buscarPorId,
  criar,
  atualizar,
  remover,
};
