import { AgentContext, ActionOutput } from './types';
import { logger } from '../utils/logger';
import {
  getOrderByNumber,
  getOrdersByCustomer,
  getCustomerByEmail,
  createRefund,
  createSupportTicket,
} from '../db';

// ── Tool implementations ──────────────────────────────────────────────────────

function tool_get_order_status(entities: Record<string, string>): ActionOutput {
  const raw = entities['order_id'] ?? entities['order_number'];

  if (raw) {
    const normalized = raw.toUpperCase().startsWith('ORD-')
      ? raw.toUpperCase()
      : `ORD-${raw}`;

    const order = getOrderByNumber(normalized);
    if (order) {
      return {
        toolUsed: 'get_order_status',
        result: {
          orderNumber: order.order_number,
          status: order.status,
          items: JSON.parse(order.items),
          total: order.total_amount,
          carrier: order.carrier,
          trackingNumber: order.tracking_number,
          estimatedDelivery: order.estimated_delivery,
          customerName: order.customer_name,
        },
        success: true,
      };
    }
    return {
      toolUsed: 'get_order_status',
      result: { message: `Order ${normalized} not found in our system.` },
      success: false,
      error: 'Order not found',
    };
  }

  // Fallback: look up by email
  const email = entities['email'];
  if (email) {
    const customer = getCustomerByEmail(email);
    if (customer) {
      const orders = getOrdersByCustomer(customer.id);
      return {
        toolUsed: 'get_order_status',
        result: {
          orders: orders.map(o => ({
            orderNumber: o.order_number,
            status: o.status,
            total: o.total_amount,
            estimatedDelivery: o.estimated_delivery,
          })),
        },
        success: true,
      };
    }
  }

  return {
    toolUsed: 'get_order_status',
    result: { message: 'Please provide your order number so I can look it up.' },
    success: false,
    error: 'No order identifier provided',
  };
}

function tool_create_refund(entities: Record<string, string>, ctx: AgentContext): ActionOutput {
  const raw = entities['order_id'] ?? entities['order_number'];
  if (!raw) {
    return {
      toolUsed: 'create_refund_request',
      result: { message: 'Please provide the order number you would like to refund.' },
      success: false,
      error: 'No order number provided',
    };
  }

  const normalized = raw.toUpperCase().startsWith('ORD-')
    ? raw.toUpperCase()
    : `ORD-${raw}`;

  const order = getOrderByNumber(normalized);
  if (!order) {
    return {
      toolUsed: 'create_refund_request',
      result: { message: `Order ${normalized} was not found in our system.` },
      success: false,
      error: 'Order not found',
    };
  }

  if (['refunded', 'cancelled'].includes(order.status)) {
    return {
      toolUsed: 'create_refund_request',
      result: {
        message: `Order ${normalized} has already been ${order.status} and cannot be refunded again.`,
        orderNumber: normalized,
        currentStatus: order.status,
      },
      success: false,
      error: `Order already ${order.status}`,
    };
  }

  const reason = entities['reason'] ?? ctx.message.content.slice(0, 120);
  const refund = createRefund(order.id, order.customer_id, reason, order.total_amount);

  return {
    toolUsed: 'create_refund_request',
    result: {
      refundId: refund.id,
      status: refund.status,
      amount: refund.amount,
      orderNumber: normalized,
      message: `Refund of $${refund.amount.toFixed(2)} initiated for order ${normalized}.`,
    },
    success: true,
  };
}

function tool_create_ticket(ctx: AgentContext): ActionOutput {
  const ticket = createSupportTicket(
    ctx.message.sessionId,
    ctx.message.userId,
    ctx.message.content,
    ctx.classification?.priority ?? 'medium',
    ctx.classification?.intent ?? 'general_inquiry'
  );
  return {
    toolUsed: 'create_support_ticket',
    result: {
      ticketId: ticket.id,
      status: ticket.status,
      priority: ticket.priority,
      message: `Support ticket ${ticket.id} has been created. Our team will follow up shortly.`,
    },
    success: true,
  };
}

function tool_lookup_customer(entities: Record<string, string>): ActionOutput {
  const email = entities['email'];
  if (!email) {
    return {
      toolUsed: 'lookup_customer',
      result: { message: 'No email address provided to look up.' },
      success: false,
      error: 'No email provided',
    };
  }
  const customer = getCustomerByEmail(email);
  if (!customer) {
    return {
      toolUsed: 'lookup_customer',
      result: { message: `No account found for ${email}.` },
      success: false,
      error: 'Customer not found',
    };
  }
  return {
    toolUsed: 'lookup_customer',
    result: {
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      customerId: customer.id,
    },
    success: true,
  };
}

// ── Main action agent ─────────────────────────────────────────────────────────

export async function runActionAgent(ctx: AgentContext): Promise<ActionOutput> {
  const start = Date.now();
  const intent = ctx.classification?.intent ?? 'general_inquiry';
  const entities = ctx.classification?.entities ?? {};

  logger.agent('ACTION', 'Starting', { intent, entities });

  let result: ActionOutput;

  switch (intent) {
    case 'order_tracking':
      result = tool_get_order_status(entities);
      break;
    case 'refund_request':
      result = tool_create_refund(entities, ctx);
      break;
    case 'technical_issue':
      result = tool_create_ticket(ctx);
      break;
    case 'escalation_needed':
      result = tool_create_ticket(ctx);
      break;
    default:
      result = { toolUsed: null, result: null, success: true };
  }

  logger.agent('ACTION', 'Done', {
    latency: Date.now() - start,
    toolUsed: result.toolUsed,
    success: result.success,
  });

  return result;
}
