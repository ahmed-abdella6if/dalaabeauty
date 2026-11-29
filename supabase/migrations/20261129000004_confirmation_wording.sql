-- =====================================================================
-- Orders are confirmed by WhatsApp OR a phone call.
-- Only replaces texts that still hold the previous default wording,
-- so anything edited in the dashboard is left alone. Safe to re-run.
-- =====================================================================
update public.store_settings
   set announcement_ar = 'شحن لكل محافظات مصر • تأكيد الطلب بالواتساب أو مكالمة'
 where id = 1 and announcement_ar = 'شحن لكل محافظات مصر • تأكيد الطلب على الواتساب';

update public.store_settings
   set announcement_en = 'Shipping all over Egypt • Orders confirmed by WhatsApp or phone call'
 where id = 1 and announcement_en = 'Shipping all over Egypt • Order confirmation on WhatsApp';

update public.store_settings
   set payment_note_ar = 'تفاصيل الدفع هيتم الاتفاق عليها معاكي على الواتساب أو بمكالمة لما فريقنا يأكد الأوردر.'
 where id = 1 and payment_note_ar = 'تفاصيل الدفع هيتم الاتفاق عليها معاكي على الواتساب لما فريقنا يأكد الأوردر.';

update public.store_settings
   set payment_note_en = 'Payment details will be agreed with you by WhatsApp or phone when our team confirms your order.'
 where id = 1 and payment_note_en = 'Payment details will be agreed with you on WhatsApp when our team confirms your order.';
