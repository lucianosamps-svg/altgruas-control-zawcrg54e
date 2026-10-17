# Configuração de Modelos de E-mail — AltGruas Control

Este guia documenta os modelos de e-mail personalizados da **AltGruas Control** (Nível 1 de personalização: assunto, remetente exibido e corpo estilizado com a identidade visual da empresa, utilizando o remetente padrão do Supabase sem necessidade de SMTP próprio).

---

## 1. Por que esta etapa precisa ser colada no Dashboard do Supabase?

O Supabase gerencia os templates de e-mail de autenticação no serviço GoTrue. Em projetos gerenciados na nuvem (hosted), as regras de segurança do Supabase exigem que o HTML e o assunto dos e-mails sejam definidos através da **interface do Supabase Dashboard** (em *Authentication -> Email Templates*) ou via token pessoal de administrador da conta (Management API). 

A confirmação de e-mail **permanece LIGADA**, garantindo conformidade e segurança no cadastro dos técnicos e gestores.

---

## 2. Passo a Passo Rápido no Dashboard do Supabase

1. Acesse o **Dashboard do Supabase**:
   👉 `https://supabase.com/dashboard/project/_/auth/url-configuration`
2. Em **Redirect URLs**, inclua o novo subdomínio próprio criado na Hostinger sem remover os existentes:
   - `https://app.altgruas.com.br/**`
   - `https://prontuario-altgruas-0e7eb.goskip.app/**` (mantido)
   - `https://prontuario-altgruas-0e7eb--preview.goskip.app/**` (mantido)
3. (Opcional seguro) O **Site URL** pode permanecer `http://localhost:3000` para desenvolvimento local, ou ser configurado para `https://app.altgruas.com.br` quando o apontamento de DNS da Hostinger estiver ativo.
4. No menu lateral, navegue até **Authentication** > **Email Templates**:
   👉 `https://supabase.com/dashboard/project/_/auth/templates`
5. Em **Email Settings** (configuração geral do remetente):
   - **Sender Name** (Nome do Remetente): `AltGruas Control`
   - **Sender Email** (opcional no nível 1): manter o padrão do Supabase (ex: `noreply@mail.app.supabase.io`) ou seu próprio se configurar SMTP no futuro.

---

## 3. Modelo 1: Confirmação de Cadastro (Signup Confirmation)

- **Template:** `Confirm signup`
- **Assunto (Subject):**
  ```text
  Confirme seu acesso — AltGruas Control
  ```
- **Arquivo no projeto:** `supabase/email-templates/signup-confirmation.html`
- **Conteúdo HTML:** Copie o conteúdo completo do arquivo `supabase/email-templates/signup-confirmation.html` e cole no campo **Body** da aba *Confirm signup*.
- **Texto Puro / Fallback (Plain Text):** Veja `supabase/email-templates/signup-confirmation.txt`.

---

## 4. Modelo 2: Redefinição de Senha (Reset Password)

- **Template:** `Reset password`
- **Assunto (Subject):**
  ```text
  Redefinição de Senha — AltGruas Control
  ```
- **Arquivo no projeto:** `supabase/email-templates/reset-password.html`
- **Conteúdo HTML:** Copie o conteúdo completo do arquivo `supabase/email-templates/reset-password.html` e cole no campo **Body** da aba *Reset password*.
- **Texto Puro / Fallback (Plain Text):** Veja `supabase/email-templates/reset-password.txt`.

---

## 5. Modelo 3: Convite de Usuário (Invite User)

- **Template:** `Invite user`
- **Assunto (Subject):**
  ```text
  Convite para a Equipe — AltGruas Control
  ```
- **Arquivo no projeto:** `supabase/email-templates/invite-user.html`
- **Conteúdo HTML:** Copie o conteúdo completo do arquivo `supabase/email-templates/invite-user.html` e cole no campo **Body** da aba *Invite user*.
- **Texto Puro / Fallback (Plain Text):** Veja `supabase/email-templates/invite-user.txt`.

---

## 6. Identidade Visual Aplicada

- **Azul-Petróleo Oficial:** `#0F4C5C` (cabeçalho institucional e títulos)
- **Laranja Oficial:** `#FF8C42` (botões CTA, destaques e detalhes do ícone)
- **Ícone:** Torre treliçada de grua de alta elevação estilizada em vetor SVG universal compatível com Outlook, Gmail, Apple Mail e navegadores web.
- **Variáveis GoTrue utilizadas:**
  - `{{ .ConfirmationURL }}`: Link direto para ativação da conta / redefinição
  - `{{ .Token }}`: Código numérico de 6 dígitos para validação rápida no app
  - `{{ .Email }}`: E-mail cadastrado
  - `{{ if .Data.nome }}{{ .Data.nome }}{{ end }}`: Nome do usuário vindo dos metadados de cadastro
