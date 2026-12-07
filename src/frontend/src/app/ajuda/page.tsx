import type { Metadata } from 'next';
import Link from 'next/link';
import { AppRoutes } from '@/utils/enums/app-routes.enum';
import styles from '../InfoPage.module.css';

export const metadata: Metadata = { title: 'Ajuda' };

/**
 * Destino do item "Ajuda" do cabeçalho.
 * Cobre dúvidas de acesso (RF-101 a RF-103), ingressos/transferências (RF-115),
 * reembolsos (RF-116) e notificações automáticas por e-mail (RF-120).
 */
export default function AjudaPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>Ajuda</h1>
      <p className={styles.lead}>
        Dúvidas frequentes sobre acesso à conta, carteira de ingressos, reembolsos e notificações
        automáticas do PassFlow.
      </p>

      <section className={styles.card} aria-labelledby="ajuda-acesso">
        <h2 className={styles.sectionTitle} id="ajuda-acesso">
          Acesso e privacidade da conta
        </h2>
        <ul className={styles.list}>
          <li>
            <p className={styles.term}>Esqueci a minha senha</p>
            <p className={styles.detail}>
              Peça um link de redefinição em{' '}
              <Link href={AppRoutes.FORGOT_PASSWORD}>Recuperar senha</Link>. Se o e-mail estiver
              cadastrado, o link será enviado em instantes e vale por 30 minutos.
            </p>
          </li>
          <li>
            <p className={styles.term}>Não consigo entrar depois de várias tentativas</p>
            <p className={styles.detail}>
              Por segurança, o acesso é bloqueado temporariamente após tentativas seguidas com senha
              errada. Aguarde alguns minutos e tente de novo.
            </p>
          </li>
          <li>
            <p className={styles.term}>Fui desconectado sem sair</p>
            <p className={styles.detail}>
              Trocar ou redefinir a senha encerra as sessões abertas em todos os aparelhos. Entre de
              novo com a senha nova.
            </p>
          </li>
          <li>
            <p className={styles.term}>Quero apagar meus dados</p>
            <p className={styles.detail}>
              Em <Link href={AppRoutes.ACCOUNT}>Minha conta</Link> você exclui a conta
              definitivamente, com anonimização dos dados pessoais conforme a LGPD.
            </p>
          </li>
        </ul>
      </section>

      <section className={styles.card} aria-labelledby="ajuda-ingressos">
        <h2 className={styles.sectionTitle} id="ajuda-ingressos">
          Ingressos, transferências e reembolsos
        </h2>
        <ul className={styles.list}>
          <li>
            <p className={styles.term}>Como transferir um ingresso para outra pessoa?</p>
            <p className={styles.detail}>
              Abra o ingresso em <Link href={AppRoutes.WALLET}>Carteira</Link>, clique em{' '}
              <strong>Transferir ingresso</strong> e informe o e-mail de quem já possui conta no
              PassFlow. A transferência é irreversível: o QR Code antigo deixa de valer na hora e um
              novo código é gerado para o destinatário.
            </p>
          </li>
          <li>
            <p className={styles.term}>Como solicitar cancelamento e reembolso?</p>
            <p className={styles.detail}>
              Acesse a aba <strong>Histórico de Pedidos</strong> dentro de{' '}
              <Link href={`${AppRoutes.WALLET}?aba=pedidos`}>Carteira</Link> e clique em{' '}
              <strong>Solicitar Reembolso</strong> no pedido pago. O estorno exige pelo menos 24
              horas de antecedência em relação ao início do evento e que nenhum ingresso do pedido
              tenha sido utilizado na portaria. Os ingressos vinculados são cancelados em instantes.
            </p>
          </li>
        </ul>
      </section>

      <section className={styles.card} aria-labelledby="ajuda-notificacoes">
        <h2 className={styles.sectionTitle} id="ajuda-notificacoes">
          Quais e-mails automáticos o PassFlow envia?
        </h2>
        <ul className={styles.list}>
          <li>
            <p className={styles.term}>Confirmação de compra e emissão de ingressos</p>
            <p className={styles.detail}>
              Assim que o pagamento é aprovado pelo parceiro financeiro, enviamos um aviso por
              e-mail informando que os ingressos já estão disponíveis na carteira digital.
            </p>
          </li>
          <li>
            <p className={styles.term}>Transferência de titularidade e reembolso</p>
            <p className={styles.detail}>
              Ao receber um ingresso transferido por outro usuário ou ao concluir o reembolso de um
              pedido, uma confirmação automática será enviada para o e-mail da conta.
            </p>
          </li>
          <li>
            <p className={styles.term}>Recuperação de senha, lembretes e avisos do evento</p>
            <p className={styles.detail}>
              Também enviamos links únicos de redefinição de senha, lembretes quando o evento está
              próximo e alertas importantes caso haja alterações de horário ou local. Como o envio
              ocorre em segundo plano, a mensagem pode levar alguns instantes para chegar — confira
              também a caixa de spam.
            </p>
          </li>
        </ul>
      </section>
    </main>
  );
}
