#  Tutorial: Consumindo a API do IFSul (Autenticação e Dados)

>## link para o video explicativo: https://youtu.be/DFxHZKlOqhE

Este repositório foi criado com fins didáticos para demonstrar, da forma mais simples e direta possível, como uma aplicação externa se comunica com a API oficial do IFSul. 

O foco aqui é o **código limpo e objetivo**: sem configurações complexas, apenas as requisições puras mostrando como gerar um token e buscar os dados de um usuário (como validar se é um professor ou aluno).

---

## 1. O Ponto de Partida: Criando a Credencial (Client ID)

Antes de escrever qualquer linha de código, nossa aplicação precisa de uma "identidade" dentro do sistema institucional. Fazemos isso gerando um **Client ID**.

**Passo a passo:**
1. Acesse o painel de administração da API: `https://suap.ifsul.edu.br/admin/api/aplicacaooauth2`
2. Clique no botão **Adicionar Aplicação OAuth2**.
3. Configure os campos obrigatórios da seguinte forma:
   * **Client type:** `Confidential`
   * **Authorization grant type:** `Authorization code`
   * **Name:** Escolha um nome para sua aplicação (ex: `App Tutorial API`).
   * **Redirect URIs:** A URL da sua aplicação (ex: `http://localhost:3000`).

Após salvar, o sistema vai gerar uma string longa (o Client ID). É ela que usaremos no nosso código para nos identificarmos.

![Imagem: Print da tela do painel do SUAP mostrando onde fica o Client ID gerado](./src/img/img1.png)

---


## 2. Testando a API pelo Navegador (Swagger)

A API possui uma interface interativa (Swagger) que lista as rotas disponíveis e permite testar requisições antes de programar.

Acessando `https://suap.ifsul.edu.br/api/docs/`, podemos explorar como os dados são organizados. Um ótimo exemplo para entender como a API funciona é a rota de diários de classe:

* **GET `/api/token/pair`**

    a) Clique na requisição e depois na opção "try it out".

    b) Preencha o seu username e sua senha.

    c) Clique em "Execute".

    d) Em  "response body" estará o seu "access" (token) e "refresh". Copie o access.

    e) Clique em Authorize 🔒 e cole em  "OAuth2TokenAuth (http, Bearer)"

    ![Imagem: Print da tela do painel do swagger mostrando Authorize e o token inserido](./src/img/img2.png)

* **GET `/api/ensinos/diarios/{semestre}`**

    a) Clique na requisição e depois na opção "try it out".

    b) Preencha o parâmetro {semestre} com o semestre que você quer consultar (ex: 2026.1).

    c) Clique em "Execute".

    d) Em  "response body" estará o seu os dados do semestre solicitado.


    ![Imagem: Print da tela do painel do swagger mostrando o resultado esperado](./src/img/img3.png)

---

## 3. Entendendo o Fluxo de Login (OAuth2 Simplificado)

Como funciona o login na prática? Para garantir a segurança, a nossa aplicação **nunca** pede a senha do usuário. Nós usamos o sistema de permissões do próprio IFSul.

**O passo a passo da viagem dos dados:**
1. **O Redirecionamento:** O usuário clica em "Login" no nosso site. Nossa aplicação envia o usuário para a página de login oficial do IFSul.
>utilizar essa URL como modelo:
>https://suap.ifsul.edu.br/o/authorize/?client_id=SEU_CLIENT_ID&redirect_uri=http://urldoseuaplicativo/callback
2. **A Autenticação:** O usuário digita sua matrícula e senha no ambiente seguro da instituição.
3. **O Retorno (Callback):** Se os dados estiverem corretos, o sistema redireciona o usuário de volta para o nosso site, trazendo junto um "código de autorização".
>http://urldoseuaplicativo/callback?code=CODIGO_QUE_FOI_GERADO
4. **Gerando o Token:** Nos bastidores (no backend), nossa aplicação pega esse código e o transforma em **Token de Acesso**. 
5. **O Acesso Liberado:** 
Quando a página /callback carrega no seu Front-end, entra em cena um pequeno script JavaScript no navegador. Ele faz o seguinte:
Lê a URL lá em cima e "recorta" a parte onde está escrito token=....
Ele dispara o pedido POST para o seu servidor na rota /salvar-token, enviando o token.
Com esse Token em mãos, nossa aplicação ganha permissão para fazer requisições e buscar os dados do usuário!

    ![Imagem: Diagrama mostrando o fluxo de login](./src/img/img4.png)

---

## 4. O Código Base (Direto ao Ponto)

No arquivo **[server.js](./server.js)** deste repositório, você encontrará o código escrito de forma "bruta" e minimalista. Ele foca apenas no essencial:
1. Receber o Token.
2. Fazer uma requisição `GET` para a rota `/api/rh/meus-dados/`.
3. Validar a permissão analisando o campo `categoria` retornado pela API (liberando acesso apenas se for `docente` ou `tecnico_administrativo`).