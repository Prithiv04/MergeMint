export interface FaqItem {
  question: string;
  answer: string;
}

export const faqItems: FaqItem[] = [
  {
    question: "What is MergeMint?",
    answer:
      "MergeMint is a GitHub-native bounty product designed to fund an issue with a Fiber hold invoice and release that reward after MergeMint verifies the contribution. Maintainers set the amount, deadline, required CI checks, and acceptance snapshot. Contributors work through a normal pull request. This website is a demo of that workflow. It is not connected to GitHub or to a Fiber node.",
  },
  {
    question: "How does GitHub bounty funding work?",
    answer:
      "A maintainer creates a bounty for one issue. The intended funding object is a single Fiber hold invoice for a fixed amount. After that invoice is funded, a contributor claims the issue and opens a pull request. MergeMint's backend then checks that the pull request is merged, that the required CI checks passed on the relevant commit, and that the configured protected files match the agreed snapshot. Settlement can be requested only after those checks succeed. This demo does not create invoices or move money.",
  },
  {
    question: "What is Nervos Fiber?",
    answer:
      "Fiber is Nervos's peer-to-peer payment channel network, anchored to CKB. A hold invoice is a fixed-amount invoice: the recipient's node can hold an incoming payment until someone who knows the preimage settles it, or until it is cancelled or expires. Fiber does not read GitHub, and one hold invoice is not a partial-settlement balance. Fiber's own documentation lives at fiber.world.",
  },
  {
    question: "How are rewards held?",
    answer:
      "In the product design, the reward is the full amount of one hold invoice. The preimage is generated outside the node and kept by MergeMint's backend, which is what allows that backend to request settlement or cancellation later. The frontend never receives a preimage. Because this demo is not connected to a Fiber node, it cannot show a live hold, a live balance, or a funding confirmation.",
  },
  {
    question: "When does a contributor receive the reward?",
    answer:
      "Only after verification succeeds. The backend can then request settlement of the whole invoice. The contributor is paid through Fiber if that settlement completes. MergeMint does not claim instant settlement. This demo never sends a settle request and never shows a payment confirmation.",
  },
  {
    question: "What happens when CI checks fail?",
    answer:
      "If a required check fails or has not finished, verification does not pass and settlement is not authorized. The backend can request cancellation when the bounty's failure conditions apply. A cancellation request is not displayed as a completed refund unless that outcome has actually been confirmed. Failed checks in this app are labelled sample fixtures, not live GitHub results.",
  },
  {
    question: "Can a maintainer cancel a bounty?",
    answer:
      "The design allows the backend to request invoice cancellation when the configured cancellation conditions apply, including before a payment arrives. Fiber's documentation says cancelling a held invoice rejects the held payment. This application does not watch a node, so it does not confirm that a refund occurred. A cancelled status appears only when the demo fixture explicitly marks that confirmation, and it is labelled as sample data.",
  },
  {
    question: "What does a public receipt prove?",
    answer:
      "A receipt is MergeMint's record of the bounty, the issue, the contributor, the pull request, the verification result, and the payment lifecycle on file. It documents what MergeMint checked and which payment state it recorded. It does not mean Fiber verified the code. Sample receipts in this demo are fixtures, not network records.",
  },
  {
    question: "Does MergeMint decide whether code is good?",
    answer:
      "No. MergeMint does not review code quality and it is not an AI reviewer. It evaluates the maintainer's conditions: the pull request was merged, the named CI checks passed on the relevant commit, and the protected acceptance files match the agreed snapshot. The maintainer chooses those checks and file paths. A change to a test file is not automatically a failure.",
  },
  {
    question: "Is MergeMint completely trustless?",
    answer:
      "No. GitHub evidence is evaluated by MergeMint's backend, not by Fiber. That backend holds the payment preimage and is the component that requests settlement or cancellation. People using the product trust that backend to apply the published rules. Fiber provides the payment-channel invoice. It does not independently verify the contribution.",
  },
  {
    question: "Does a contributor need a special wallet?",
    answer:
      "A real Fiber payout would require the contributor to receive the invoice's currency over Fiber. This demo does not connect a wallet, does not ask for keys, and does not implement payout. You can explore the sample workspace without one.",
  },
  {
    question: "Is MergeMint available on mainnet?",
    answer:
      "No. Mainnet support is not implemented or tested in this project. There is no live Fiber node, no GitHub App, and no production settlement path. The workspace is a local demo with sample data.",
  },
];
