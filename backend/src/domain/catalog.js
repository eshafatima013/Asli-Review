// Shared vocabulary: review aspects, verification labels, case states.

export const ASPECTS = {
  fit: 'Size & fit',
  colour: 'Colour vs photo',
  fabric: 'Fabric & feel',
  stitching: 'Stitching & finishing',
  design: 'Print / embroidery',
  delivery: 'Delivery time',
  packaging: 'Packaging',
  value: 'Price & value',
  service: 'Seller service',
  wrong_item: 'Wrong item sent',
};

// Aspects that point at the product itself (used by BatchWatch)
export const QUALITY_ASPECTS = ['stitching', 'fabric', 'design', 'wrong_item'];

// Verification labels. Each one says what it means AND what it does not prove.
export const LABELS = {
  order_linked: {
    name: 'Order-linked',
    means: 'Attached to an order record in the seller’s system.',
    notProof: 'Does not prove the buyer personally wrote it.',
  },
  buyer_confirmed: {
    name: 'Buyer-confirmed',
    means: 'Submitted through the one-time link sent for this order, and the buyer confirmed the last 4 digits of the order phone.',
    notProof: 'Does not prove the opinion is unbiased.',
  },
  delivery_confirmed: {
    name: 'Delivery-confirmed',
    means: 'A delivery event is recorded from the courier or from the buyer.',
    notProof: 'Does not prove the parcel contents were correct.',
  },
  evidence_backed: {
    name: 'Evidence-backed',
    means: 'A packing photo or buyer photo is attached to the order.',
    notProof: 'Does not make the evidence automatically authentic or conclusive.',
  },
  unverified: {
    name: 'Not order-linked',
    means: 'No matching order record was found.',
    notProof: 'Not counted in the verified rating.',
  },
};

export const CASE_STATES = {
  open: 'Open',
  proposed: 'Action proposed',
  action_taken: 'Action taken',
  resolved: 'Customer-confirmed resolved',
  unconfirmed: 'Unconfirmed',
};

export const ACTIONS = {
  exchange: 'Size / item exchange',
  refund: 'Full refund',
  partial_refund: 'Partial refund / voucher',
  repair: 'Free repair / alteration',
  explanation: 'Explanation & apology',
};

export const ORDER_STATES = ['placed', 'packed', 'dispatched', 'delivered', 'returned'];

// Minimum group size before any "People like me" aggregate is shown (privacy rule).
export const MIN_GROUP = 5;
