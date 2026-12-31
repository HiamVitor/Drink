# Especificação de Segurança — Carias Bebidas (Firestore)

## Invariantes de Dados
1. Cada documento em `/users/{userId}/data/{docId}` e `/users/{userId}/shoppingItems/{itemId}` só pode ser lido ou alterado pelo próprio `userId` autenticado com `email_verified == true`.
2. Nenhum documento no Firestore armazena email, telefone ou endereço (PII zero).
3. Cardápios em `/partyMenus/{menuId}` são legíveis por `get` através do link exato quando `active == true`, mas só podem ser criados, atualizados ou removidos pelo anfitrião (`ownerId == request.auth.uid`). Listagem (`list`) exige `resource.data.ownerId == request.auth.uid`.
4. Escolhas em `/partyMenus/{menuId}/picks/{voterId}` só podem ser gravadas se o cardápio pai existir e estiver com `active == true`, e cada usuário só escreve no próprio `voterId == request.auth.uid`.
5. Todos os timestamps (`createdAt`, `updatedAt`) devem coincidir exatamente com `request.time`.
6. Todos os campos de texto, números e listas têm validação de tipo e limites rígidos de tamanho.
7. Campos imutáveis (`ownerId`, `voterId`, `createdAt`) não podem ser alterados em updates.

## Payload Tests ("Dirty Dozen")
1. **Identity Spoofing (Bar):** Criar `/users/uidA/data/bar` autenticado como `uidB` → `PERMISSION_DENIED`.
2. **Owner Forgery (PartyMenu):** Criar `/partyMenus/m1` com `ownerId: "outro"` diferente de `request.auth.uid` → `PERMISSION_DENIED`.
3. **Shadow Field Injection:** Criar `/partyMenus/m1` com campo extra `isAdmin: true` → `PERMISSION_DENIED`.
4. **Timestamp Forgery:** Criar `/partyMenus/m1` com `createdAt` do cliente em vez de `request.time` → `PERMISSION_DENIED`.
5. **Unverified Email Write:** Criar `/users/uidA/shoppingItems/i1` com `email_verified: false` → `PERMISSION_DENIED`.
6. **ID Poisoning:** Acessar `/partyMenus/<id com 200 chars ou caracteres inválidos>` → `PERMISSION_DENIED`.
7. **Array Exhaustion:** Enviar `drinkIds` com 100 itens em `/partyMenus/m1` (máx 40) → `PERMISSION_DENIED`.
8. **Value Poisoning on Update:** Atualizar `active` para `"sim"` (string em vez de boolean) em `/partyMenus/m1` → `PERMISSION_DENIED`.
9. **Closed Menu Vote:** Criar `/partyMenus/mClosed/picks/uidB` quando `active == false` → `PERMISSION_DENIED`.
10. **Other Guest Vote Tampering:** Atualizar `/partyMenus/m1/picks/uidA` autenticado como `uidB` → `PERMISSION_DENIED`.
11. **Immutable Field Modification:** Alterar `ownerId` ou `createdAt` em update de `/partyMenus/m1` → `PERMISSION_DENIED`.
12. **Blanket List Scraping:** Executar `list` em `/partyMenus` sem filtro `ownerId == request.auth.uid` → `PERMISSION_DENIED`.
