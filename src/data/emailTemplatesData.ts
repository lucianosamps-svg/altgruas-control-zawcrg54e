export interface EmailTemplateItem {
  id: 'signup' | 'reset' | 'invite'
  nome: string
  descricao: string
  abaSupabase: string
  assuntoSugerido: string
  remetenteSugerido: string
  htmlContent: string
  textContent: string
}

export const EMAIL_TEMPLATES: EmailTemplateItem[] = [
  {
    id: 'signup',
    nome: 'Confirmação de Cadastro',
    descricao:
      'Disparado quando um novo técnico ou gestor é cadastrado e precisa validar o e-mail para ativar o acesso.',
    abaSupabase: 'Confirm signup',
    assuntoSugerido: 'Confirme seu acesso — AltGruas Control',
    remetenteSugerido: 'AltGruas Control',
    htmlContent: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirme seu acesso — AltGruas Control</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B; -webkit-font-smoothing: antialiased; line-height: 1.6;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F1F5F9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(15, 76, 92, 0.08); border: 1px solid #E2E8F0;">
          <tr>
            <td style="background-color: #0F4C5C; padding: 36px 32px; text-align: center; border-bottom: 4px solid #FF8C42;">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center" style="margin: 0 auto 14px auto;">
                <tr>
                  <td align="center" style="width: 56px; height: 56px; background-color: #FF8C42; border-radius: 14px; text-align: center; vertical-align: middle;">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display: block; margin: 0 auto;">
                      <line x1="8" y1="21" x2="8" y2="5"></line>
                      <line x1="12" y1="21" x2="12" y2="5"></line>
                      <line x1="8" y1="9" x2="12" y2="13"></line>
                      <line x1="8" y1="13" x2="12" y2="9"></line>
                      <line x1="8" y1="17" x2="12" y2="21"></line>
                      <line x1="8" y1="21" x2="12" y2="17"></line>
                      <line x1="2" y1="5" x2="22" y2="5"></line>
                      <polyline points="5 5 10 2 12 2 19 5"></polyline>
                      <line x1="18" y1="5" x2="18" y2="11"></line>
                      <circle cx="18" cy="12" r="1" fill="#FFFFFF"></circle>
                    </svg>
                  </td>
                </tr>
              </table>
              <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #FFFFFF; letter-spacing: -0.5px; line-height: 1.2;">
                AltGruas <span style="color: #FF8C42; font-weight: 700; font-size: 14px; text-transform: uppercase; letter-spacing: 2px;">Control</span>
              </h1>
              <p style="margin: 6px 0 0 0; font-size: 12px; color: #E0EFF2; letter-spacing: 0.3px; font-weight: 500;">
                Gestão de Frota, Gruas &amp; Elevadores de Cremalheira
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 36px 32px 28px 32px;">
              <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #0F4C5C; line-height: 1.3;">
                Olá{{ if .Data.nome }}, <strong>{{ .Data.nome }}</strong>{{ end }}!
              </h2>
              <p style="margin: 0 0 16px 0; font-size: 14px; color: #334155; line-height: 1.6;">
                Você foi cadastrado no sistema <strong>AltGruas Control</strong> com o e-mail <strong style="color: #0F4C5C;">{{ .Email }}</strong>.
              </p>
              <p style="margin: 0 0 24px 0; font-size: 14px; color: #334155; line-height: 1.6;">
                Para liberar o seu acesso à plataforma de gestão de equipamentos, ordens de serviço em campo e apoio à organização de controles conforme NR-18 / NR-35, confirme seu endereço de e-mail clicando no botão abaixo:
              </p>
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center" style="margin: 28px auto;">
                <tr>
                  <td align="center" style="border-radius: 10px; background-color: #FF8C42; box-shadow: 0 4px 12px rgba(255, 140, 66, 0.35);">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 14px 32px; font-size: 15px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 10px; letter-spacing: 0.2px;">
                      Confirmar meu acesso &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 24px 0; background-color: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 10px; padding: 14px 18px;">
                <tr>
                  <td style="font-size: 12px; color: #64748B; text-align: center;">
                    Ou, se solicitado no app, informe este código de validação de 6 dígitos:<br>
                    <span style="display: inline-block; margin-top: 6px; font-family: 'Courier New', Courier, monospace; font-size: 20px; font-weight: 800; color: #0F4C5C; letter-spacing: 4px;">
                      {{ .Token }}
                    </span>
                  </td>
                </tr>
              </table>
              <p style="margin: 20px 0 0 0; font-size: 11px; color: #64748B; line-height: 1.5; word-break: break-all;">
                Se o botão não abrir, copie e cole o link a seguir no seu navegador:<br>
                <a href="{{ .ConfirmationURL }}" style="color: #0F4C5C; text-decoration: underline;">{{ .ConfirmationURL }}</a>
              </p>
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 24px 0 0 0; background-color: #F0FDF4; border-left: 3px solid #16A34A; border-radius: 4px; padding: 10px 14px;">
                <tr>
                  <td style="font-size: 12px; color: #166534; line-height: 1.5;">
                    <strong>Perfil técnico e rastreabilidade:</strong> Seu acesso organiza registros de manutenções, inspeções e relatórios técnicos com identificação e histórico por operador.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color: #F8FAFC; padding: 20px 32px; border-top: 1px solid #E2E8F0; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #64748B; line-height: 1.5;">
                Este e-mail é destinado exclusivamente ao usuário cadastrado. Se você não solicitou este acesso, ignore esta mensagem com segurança.
              </p>
              <p style="margin: 6px 0 0 0; font-size: 11px; font-weight: 600; color: #0F4C5C;">
                AltGruas Control &bull; Rastreabilidade e Manutenção de Gruas e Elevadores
              </p>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; margin-top: 16px;">
          <tr>
            <td align="center" style="font-size: 11px; color: #94A3B8; line-height: 1.5;">
              AltGruas Locação &amp; Manutenção de Equipamentos de Obra<br>
              Ambiente protegido &bull; NR-18 / NR-35
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    textContent: `AltGruas Control — Confirmação de Cadastro
===========================================

Olá{{ if .Data.nome }}, {{ .Data.nome }}{{ end }}!

Você foi cadastrado no sistema AltGruas Control com o e-mail: {{ .Email }}

Para liberar o seu acesso à plataforma de gestão de frota, manutenção de gruas/cremalheiras e controles conforme NR-18 / NR-35, confirme seu e-mail acessando o link abaixo:

{{ .ConfirmationURL }}

Se o aplicativo solicitar o código de validação de 6 dígitos, utilize:
Código: {{ .Token }}

Este link é pessoal e intransferível. Se você não solicitou este acesso, desconsidere esta mensagem com segurança.

Atenciosamente,
Equipe AltGruas Control
Rastreabilidade e Manutenção de Equipamentos`,
  },
  {
    id: 'reset',
    nome: 'Redefinição de Senha',
    descricao:
      'Enviado quando o usuário solicita esquecimento de senha ou um administrador dispara recuperação de acesso.',
    abaSupabase: 'Reset password',
    assuntoSugerido: 'Redefinição de Senha — AltGruas Control',
    remetenteSugerido: 'AltGruas Control',
    htmlContent: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Redefinição de Senha — AltGruas Control</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B; -webkit-font-smoothing: antialiased; line-height: 1.6;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F1F5F9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(15, 76, 92, 0.08); border: 1px solid #E2E8F0;">
          <tr>
            <td style="background-color: #0F4C5C; padding: 36px 32px; text-align: center; border-bottom: 4px solid #FF8C42;">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center" style="margin: 0 auto 14px auto;">
                <tr>
                  <td align="center" style="width: 56px; height: 56px; background-color: #FF8C42; border-radius: 14px; text-align: center; vertical-align: middle;">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display: block; margin: 0 auto;">
                      <line x1="8" y1="21" x2="8" y2="5"></line>
                      <line x1="12" y1="21" x2="12" y2="5"></line>
                      <line x1="8" y1="9" x2="12" y2="13"></line>
                      <line x1="8" y1="13" x2="12" y2="9"></line>
                      <line x1="8" y1="17" x2="12" y2="21"></line>
                      <line x1="8" y1="21" x2="12" y2="17"></line>
                      <line x1="2" y1="5" x2="22" y2="5"></line>
                      <polyline points="5 5 10 2 12 2 19 5"></polyline>
                      <line x1="18" y1="5" x2="18" y2="11"></line>
                      <circle cx="18" cy="12" r="1" fill="#FFFFFF"></circle>
                    </svg>
                  </td>
                </tr>
              </table>
              <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #FFFFFF; letter-spacing: -0.5px; line-height: 1.2;">
                AltGruas <span style="color: #FF8C42; font-weight: 700; font-size: 14px; text-transform: uppercase; letter-spacing: 2px;">Control</span>
              </h1>
              <p style="margin: 6px 0 0 0; font-size: 12px; color: #E0EFF2; letter-spacing: 0.3px; font-weight: 500;">
                Redefinição Segura de Credenciais de Acesso
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 36px 32px 28px 32px;">
              <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #0F4C5C; line-height: 1.3;">
                Redefinição de Senha
              </h2>
              <p style="margin: 0 0 16px 0; font-size: 14px; color: #334155; line-height: 1.6;">
                Recebemos uma solicitação para redefinir a senha da sua conta vinculada ao e-mail <strong style="color: #0F4C5C;">{{ .Email }}</strong> no <strong>AltGruas Control</strong>.
              </p>
              <p style="margin: 0 0 24px 0; font-size: 14px; color: #334155; line-height: 1.6;">
                Para cadastrar uma nova senha e restabelecer seu acesso, clique no botão seguro abaixo:
              </p>
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center" style="margin: 28px auto;">
                <tr>
                  <td align="center" style="border-radius: 10px; background-color: #FF8C42; box-shadow: 0 4px 12px rgba(255, 140, 66, 0.35);">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 14px 32px; font-size: 15px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 10px; letter-spacing: 0.2px;">
                      Redefinir minha senha &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 24px 0; background-color: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 10px; padding: 14px 18px;">
                <tr>
                  <td style="font-size: 12px; color: #64748B; text-align: center;">
                    Ou utilize este código temporário se solicitado no app:<br>
                    <span style="display: inline-block; margin-top: 6px; font-family: 'Courier New', Courier, monospace; font-size: 20px; font-weight: 800; color: #0F4C5C; letter-spacing: 4px;">
                      {{ .Token }}
                    </span>
                  </td>
                </tr>
              </table>
              <p style="margin: 20px 0 0 0; font-size: 11px; color: #64748B; line-height: 1.5; word-break: break-all;">
                Se preferir, copie e cole este link no navegador:<br>
                <a href="{{ .ConfirmationURL }}" style="color: #0F4C5C; text-decoration: underline;">{{ .ConfirmationURL }}</a>
              </p>
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 24px 0 0 0; background-color: #FEF3C7; border-left: 3px solid #D97706; border-radius: 4px; padding: 10px 14px;">
                <tr>
                  <td style="font-size: 12px; color: #92400E; line-height: 1.5;">
                    <strong>Não solicitou a troca de senha?</strong> Desconsidere este e-mail. Sua senha atual permanecerá inalterada e seu acesso segue seguro.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color: #F8FAFC; padding: 20px 32px; border-top: 1px solid #E2E8F0; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #64748B; line-height: 1.5;">
                AltGruas Control &bull; Gestão de Frota e Manutenção Técnica
              </p>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; margin-top: 16px;">
          <tr>
            <td align="center" style="font-size: 11px; color: #94A3B8; line-height: 1.5;">
              AltGruas Locação &amp; Manutenção de Equipamentos de Obra
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    textContent: `AltGruas Control — Redefinição de Senha
=======================================

Recebemos uma solicitação para redefinir a senha da sua conta associada ao e-mail {{ .Email }} no AltGruas Control.

Para cadastrar uma nova senha, utilize o link seguro abaixo:
{{ .ConfirmationURL }}

Se o aplicativo solicitar o código de validação, informe:
Código: {{ .Token }}

Caso você não tenha solicitado esta troca, pode ignorar esta mensagem com total segurança. Sua senha permanecerá a mesma.

Atenciosamente,
Equipe AltGruas Control
Gestão de Frota e Manutenção Técnica`,
  },
  {
    id: 'invite',
    nome: 'Convite para Usuário',
    descricao:
      'Disparado quando um administrador convida diretamente um técnico ou engenheiro por e-mail no painel.',
    abaSupabase: 'Invite user',
    assuntoSugerido: 'Convite para a Equipe — AltGruas Control',
    remetenteSugerido: 'AltGruas Control',
    htmlContent: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Convite para a Equipe — AltGruas Control</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B; -webkit-font-smoothing: antialiased; line-height: 1.6;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F1F5F9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(15, 76, 92, 0.08); border: 1px solid #E2E8F0;">
          <tr>
            <td style="background-color: #0F4C5C; padding: 36px 32px; text-align: center; border-bottom: 4px solid #FF8C42;">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center" style="margin: 0 auto 14px auto;">
                <tr>
                  <td align="center" style="width: 56px; height: 56px; background-color: #FF8C42; border-radius: 14px; text-align: center; vertical-align: middle;">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display: block; margin: 0 auto;">
                      <line x1="8" y1="21" x2="8" y2="5"></line>
                      <line x1="12" y1="21" x2="12" y2="5"></line>
                      <line x1="8" y1="9" x2="12" y2="13"></line>
                      <line x1="8" y1="13" x2="12" y2="9"></line>
                      <line x1="8" y1="17" x2="12" y2="21"></line>
                      <line x1="8" y1="21" x2="12" y2="17"></line>
                      <line x1="2" y1="5" x2="22" y2="5"></line>
                      <polyline points="5 5 10 2 12 2 19 5"></polyline>
                      <line x1="18" y1="5" x2="18" y2="11"></line>
                      <circle cx="18" cy="12" r="1" fill="#FFFFFF"></circle>
                    </svg>
                  </td>
                </tr>
              </table>
              <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #FFFFFF; letter-spacing: -0.5px; line-height: 1.2;">
                AltGruas <span style="color: #FF8C42; font-weight: 700; font-size: 14px; text-transform: uppercase; letter-spacing: 2px;">Control</span>
              </h1>
              <p style="margin: 6px 0 0 0; font-size: 12px; color: #E0EFF2; letter-spacing: 0.3px; font-weight: 500;">
                Convite Corporativo &bull; Gestão de Gruas e Elevadores
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 36px 32px 28px 32px;">
              <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #0F4C5C; line-height: 1.3;">
                Você foi convidado para a equipe AltGruas!
              </h2>
              <p style="margin: 0 0 16px 0; font-size: 14px; color: #334155; line-height: 1.6;">
                A administração do <strong>AltGruas Control</strong> cadastrou um convite para você ingressar no sistema com o e-mail <strong style="color: #0F4C5C;">{{ .Email }}</strong>.
              </p>
              <p style="margin: 0 0 24px 0; font-size: 14px; color: #334155; line-height: 1.6;">
                Ao aceitar o convite, você poderá cadastrar sua senha de acesso e começar a registrar ou acompanhar a frota, atendimentos de campo e manutenções.
              </p>
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center" style="margin: 28px auto;">
                <tr>
                  <td align="center" style="border-radius: 10px; background-color: #FF8C42; box-shadow: 0 4px 12px rgba(255, 140, 66, 0.35);">
                    <a href="{{ .ConfirmationURL }}" target="_blank" style="display: inline-block; padding: 14px 32px; font-size: 15px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 10px; letter-spacing: 0.2px;">
                      Aceitar convite &amp; definir senha &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin: 20px 0 0 0; font-size: 11px; color: #64748B; line-height: 1.5; word-break: break-all;">
                Se o botão não funcionar, acesse o link direto:<br>
                <a href="{{ .ConfirmationURL }}" style="color: #0F4C5C; text-decoration: underline;">{{ .ConfirmationURL }}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: #F8FAFC; padding: 20px 32px; border-top: 1px solid #E2E8F0; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #64748B; line-height: 1.5;">
                AltGruas Control &bull; Rastreabilidade e Manutenção NR-18 / NR-35
              </p>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; margin-top: 16px;">
          <tr>
            <td align="center" style="font-size: 11px; color: #94A3B8; line-height: 1.5;">
              AltGruas Locação &amp; Manutenção de Equipamentos de Obra
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    textContent: `AltGruas Control — Convite para a Equipe
=========================================

Você foi convidado para ingressar no AltGruas Control com o e-mail: {{ .Email }}

Para aceitar o convite e definir sua senha de acesso ao sistema de gestão de gruas e elevadores, clique no link abaixo:

{{ .ConfirmationURL }}

Se você não esperava por este convite, pode ignorar esta mensagem com total segurança.

Atenciosamente,
Equipe AltGruas Control
Rastreabilidade e Manutenção de Equipamentos`,
  },
]
