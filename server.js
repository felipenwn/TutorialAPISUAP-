// ============================================================================
// 1. IMPORTAÇÕES BÁSICAS
// ============================================================================
const express = require('express');        // Cria o nosso servidor
const cookieParser = require('cookie-parser'); // Permite ler os cookies do navegador
const axios = require('axios');            // Biblioteca para fazer requisições (ir buscar os dados na API)

const app = express();
app.use(express.json());       // Permite que nosso servidor entenda dados no formato JSON
app.use(cookieParser());       // Ativa o leitor de cookies

// ============================================================================
// 2. ROTA PARA SALVAR O TOKEN
// Após o usuário logar no sistema oficial do IFSul, nosso frontend recebe um token.
// Ele manda esse token para cá, e nós guardamos em um "cofre" no navegador chamado Cookie.
// ============================================================================
app.post('/salvar-token', (req, res) => {
    // Pegamos o token que veio do front-end
    const token = req.body.token;

    // Salvamos dentro de um cookie chamado 'SUAP_token'
    // O 'httpOnly: true' é uma medida de segurança que impede que scripts maliciosos leiam esse cookie
    res.cookie('SUAP_token', token, {
        httpOnly: true, 
    });

    res.send({ mensagem: 'Token guardado com sucesso no navegador!' });
});

// ============================================================================
// 3. O CORAÇÃO DO SISTEMA: VALIDAÇÃO DE USUÁRIO (MIDDLEWARE)
// Toda vez que o usuário tentar acessar uma página restrita, ele passa por aqui primeiro.
// ============================================================================
const validarProfessorOuTecnico = async (req, res, next) => {
    // 1º Passo: Pegar a "chave" (token) do cofre (cookie)
    const token = req.cookies.SUAP_token;

    if (!token) {
        return res.status(401).send('Erro: Você não está logado!');
    }

    // 2º Passo: Ir até a API oficial do SUAP e perguntar "De quem é este token?"
    // Usamos o link bruto da API e passamos o token no cabeçalho (Header) da requisição
    const respostaSuap = await axios.get('https://suap.ifsul.edu.br/api/rh/meus-dados/', {
        headers: { Authorization: 'Bearer ' + token }
    });

    // 3º Passo: Analisar a resposta do SUAP
    const dadosDoUsuario = respostaSuap.data;
    const categoria = dadosDoUsuario.vinculo.categoria; // Aqui o SUAP diz se é aluno, docente, etc.

    // 4º Passo: A Regra de Negócio (O Bloqueio)
    // Se a categoria não for docente E não for técnico, nós barramos a pessoa aqui mesmo.
    if (categoria !== 'docente' && categoria !== 'tecnico_administrativo') {
        return res.status(403).send('Acesso Negado! Apenas professores e servidores podem acessar.');
    }

    // 5º Passo: O Acesso é Liberado!
    // Guardamos os dados na requisição e mandamos seguir em frente usando o next()
    req.dadosDoUsuario = dadosDoUsuario;
    next();
};

// ============================================================================
// 4. ROTA PROTEGIDA (USANDO OS DADOS DA API)
// Esta rota usa o "validarProfessorOuTecnico". Ninguém entra aqui sem passar pelo teste.
// ============================================================================
app.get('/meus-dados', validarProfessorOuTecnico, (req, res) => {
    // Se o código chegou até aqui, o usuário é definitivamente um professor ou técnico.
    // Simplesmente devolvemos os dados que a API do SUAP nos forneceu!
    res.json(req.dadosDoUsuario);
});

// ============================================================================
// 5. ROTA DE LOGOUT (SAIR)
// ============================================================================
app.post('/sair', (req, res) => {
    // Para deslogar, basta destruir o cookie onde o token estava guardado
    res.clearCookie('SUAP_token');
    res.send({ mensagem: 'Você saiu do sistema.' });
});

// ============================================================================
// LIGANDO O SERVIDOR
// ============================================================================
app.listen(3000, () => {
    console.log('Servidor de Tutorial rodando na porta 3000!');
});