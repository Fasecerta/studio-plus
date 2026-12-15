# Especificação de Segurança — Débora Araújo Studio

## 1. Invariantes de Dados
1. Nenhum usuário não autenticado pode ler dados pessoais (`appointments`, `clients`, `financial_entries`, `staff_users`, `giveaway_entries`).
2. A disponibilidade pública de horários (`public_slots`) nunca armazena nome, telefone, e-mail ou UID de clientes.
3. Todo pré-agendamento criado por cliente deve nascer obrigatoriamente com `status == 'pending'`, `isRecordedInFinance == false` e `clientUid == request.auth.uid`.
4. A criação de um slot público por cliente exige criação atômica do agendamento correspondente no mesmo lote (`getAfter`).
5. Apenas administradores verificados (`isAdmin()`) podem alterar configurações do estúdio, preços, finanças, portfólio, carrossel, usuários da equipe e ganhadores de sorteios.
6. Todo campo string possui validação de tamanho máximo (`.size() <= MAX`) e todo ID segue `^[a-zA-Z0-9_-]+$`.
7. Timestamps `createdAt` e `updatedAt` são validados via `request.time`, e `createdAt` é imutável.

## 2. "Dirty Dozen" — Payloads Maliciosos Testados
1. **Shadow Field Injection**: Criar agendamento com campo extra `isAdmin: true`.
2. **Privilege Escalation on Appointment**: Cliente tentando criar agendamento já com `status: 'confirmed'` ou `isRecordedInFinance: true`.
3. **Identity Spoofing**: Cliente autenticada tentando criar agendamento com `clientUid` de outra pessoa.
4. **Cross-Tenant PII Read**: Cliente tentando listar todos os `appointments` sem filtrar pelo próprio `clientUid`, ou ler `clients`.
5. **Financial Tampering**: Cliente tentando criar ou ler `financial_entries`.
6. **Admin Impersonation**: Usuário comum tentando escrever em `/admins/{uid}` ou `/staff_users/{id}`.
7. **Unverified Email Write**: Token com `email_verified: false` tentando gravar dados.
8. **ID Poisoning**: Caminho de documento com mais de 128 caracteres ou caracteres inválidos (`/services/..hack`).
9. **Denial of Wallet Payload**: String de 1MB no campo `notes` ou `comment`.
10. **Immutable Field Mutation**: Tentar alterar `createdAt` ou `clientUid` durante atualização.
11. **Terminal State Bypass**: Cliente tentando alterar agendamento após `status == 'completed'` ou `'cancelled'`.
12. **Orphan Slot Creation**: Cliente tentando criar `public_slots/{id}` sem criar `appointments/{id}` no mesmo batch.
