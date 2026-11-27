-- Run this ONCE in Supabase SQL Editor (new empty query, nothing selected, then Run).
-- It is safe to run again.

-- ---------------------------------------------------------------------
-- Table privileges for the Data API.
-- New Supabase projects no longer grant these automatically.
-- Row Level Security (above) still decides which ROWS each role can see/change.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.categories, public.products, public.product_images,
                public.governorates, public.store_settings
  to anon, authenticated;

grant insert, update, delete on public.categories, public.products,
                                public.product_images, public.governorates
  to authenticated;
grant update on public.store_settings to authenticated;

grant select, insert, update, delete on public.orders, public.order_items to authenticated;
grant select on public.admins to authenticated;

grant usage, select on all sequences in schema public to authenticated;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.place_order(jsonb, jsonb, text) to anon, authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;


-- =====================================================================
-- Dalaa Beauty — initial data (settings, governorates, categories, products)
-- Safe to re-run: uses ON CONFLICT.
-- =====================================================================

-- Store settings ------------------------------------------------------
insert into public.store_settings (
  id, store_name_ar, store_name_en, tagline_ar, tagline_en,
  announcement_ar, announcement_en,
  default_shipping_fee, free_shipping_enabled, free_shipping_min,
  whatsapp_number, whatsapp_float_enabled, whatsapp_template,
  facebook_url, instagram_url, tiktok_url,
  contact_phone, contact_email, address_ar, address_en, working_hours_ar, working_hours_en,
  default_language
) values (
  1, 'Dalaa Beauty', 'Dalaa Beauty',
  'من حقك الدلع', 'You deserve to be pampered',
  'الدفع عند الاستلام • شحن لكل محافظات مصر', 'Cash on delivery • Shipping all over Egypt',
  60, false, null,
  '01069113801', true,
  'أهلاً يا {customer_name} ❤️\nمعاكي فريق Dalaa Beauty.\nبنأكد معاكي تفاصيل الأوردر رقم {order_number}:\n\n{items}\n\nقيمة المنتجات: {subtotal}\nالشحن: {shipping}\nالإجمالي النهائي: {total}\n\nالعنوان: {governorate} - {city} - {address}\n\nمن فضلك أكدي لنا الطلب والعنوان عشان نبدأ في تجهيزه ❤️\nشكراً لثقتك في Dalaa Beauty.',
  'https://www.facebook.com/share/19s5aWzZch/?mibextid=wwXIfr', '', '',
  '01069113801', null, 'مصر', 'Egypt',
  'يومياً من ١١ الصبح لـ ١١ بالليل', 'Daily, 11 AM – 11 PM',
  'ar'
) on conflict (id) do nothing;

-- Governorates (27) — shipping_fee NULL = use the default fee ---------
insert into public.governorates (code, name_ar, name_en, shipping_fee, sort_order) values
  ('CAI', 'القاهرة',        'Cairo',           60,  1),
  ('GIZ', 'الجيزة',         'Giza',            60,  2),
  ('ALX', 'الإسكندرية',     'Alexandria',      70,  3),
  ('QLB', 'القليوبية',      'Qalyubia',        65,  4),
  ('SHR', 'الشرقية',        'Sharqia',         70,  5),
  ('DKH', 'الدقهلية',       'Dakahlia',        70,  6),
  ('GHR', 'الغربية',        'Gharbia',         70,  7),
  ('MNF', 'المنوفية',       'Monufia',         70,  8),
  ('BHR', 'البحيرة',        'Beheira',         70,  9),
  ('KFS', 'كفر الشيخ',      'Kafr El Sheikh',  70, 10),
  ('DMT', 'دمياط',          'Damietta',        75, 11),
  ('PTS', 'بورسعيد',        'Port Said',       75, 12),
  ('ISM', 'الإسماعيلية',    'Ismailia',        75, 13),
  ('SUZ', 'السويس',         'Suez',            75, 14),
  ('FYM', 'الفيوم',         'Faiyum',          80, 15),
  ('BNS', 'بني سويف',       'Beni Suef',       80, 16),
  ('MNY', 'المنيا',         'Minya',           85, 17),
  ('AST', 'أسيوط',          'Assiut',          90, 18),
  ('SHG', 'سوهاج',          'Sohag',           90, 19),
  ('QNA', 'قنا',            'Qena',            95, 20),
  ('LXR', 'الأقصر',         'Luxor',           95, 21),
  ('ASN', 'أسوان',          'Aswan',          100, 22),
  ('BSH', 'البحر الأحمر',   'Red Sea',        110, 23),
  ('WAD', 'الوادي الجديد',  'New Valley',     120, 24),
  ('MTR', 'مطروح',          'Matrouh',        110, 25),
  ('SIN', 'شمال سيناء',     'North Sinai',    120, 26),
  ('JS',  'جنوب سيناء',     'South Sinai',    120, 27)
on conflict (code) do nothing;

-- Categories ----------------------------------------------------------
insert into public.categories (slug, name_ar, name_en, description_ar, description_en, sort_order) values
  ('moroccan-hammam', 'الحمام المغربي', 'Moroccan Hammam',
   'كل اللي محتاجاه لطقوس حمام مغربي كامل في بيتك', 'Everything you need for a full Moroccan hammam ritual at home', 1),
  ('natural-skincare', 'العناية الطبيعية', 'Natural Skincare',
   'خلطات طبيعية لبشرة صافية ونضرة', 'Natural blends for clear, glowing skin', 2),
  ('hammam-tools', 'أدوات الحمام', 'Hammam Tools',
   'أدوات تقشير أصلية بتفرق من أول استخدام', 'Authentic exfoliation tools you will feel from the first use', 3)
on conflict (slug) do nothing;

-- Products ------------------------------------------------------------
insert into public.products (
  slug, category_id, name_ar, name_en,
  short_description_ar, short_description_en,
  description_ar, description_en,
  usage_ar, usage_en, ingredients_ar, ingredients_en, size_ar, size_en,
  price, discount_price, stock, is_featured, sort_order
) values
(
  'moroccan-olive-oil-soap',
  (select id from public.categories where slug = 'moroccan-hammam'),
  'صابون مغربي بزيت الزيتون', 'Moroccan Olive Oil Soap',
  'الصابونة البلدي الأصلية، أساس أي حمام مغربي', 'The authentic black soap — the heart of every hammam',
  'الصابون المغربي الأسود الأصلي بزيت الزيتون، قوامه كريمي وبيطري البشرة وبيجهزها للتقشير. بيفتح المسام وبينضف بعمق من غير ما ينشف بشرتك، وبيسيبها ناعمة زي الحرير من أول مرة.',
  'Authentic Moroccan black soap made with olive oil. Its creamy texture softens the skin and prepares it for exfoliation, opening pores and cleansing deeply without drying — leaving your skin silky smooth from the very first use.',
  'افردي كمية صغيرة على جسمك وهو مبلول، سيبيه ٥-١٠ دقايق في جو البخار، وبعدين اشطفيه وكملي بالليفة المغربية.',
  'Apply a small amount to damp skin, leave for 5–10 minutes in a steamy room, rinse, then exfoliate with the Moroccan glove.',
  'زيت زيتون، زيتون أسود مهروس، جلسرين طبيعي.', 'Olive oil, crushed black olives, natural glycerin.',
  '٢٥٠ جم', '250 g',
  180, 155, 60, true, 1
),
(
  'moroccan-clay',
  (select id from public.categories where slug = 'natural-skincare'),
  'طمي مغربي', 'Moroccan Clay',
  'طين الغاسول الطبيعي لتنضيف عميق ونضارة', 'Natural Ghassoul clay for a deep cleanse and glow',
  'طمي الغاسول المغربي الطبيعي ١٠٠٪، بيشد المسام وبيمتص الدهون الزيادة وبيشيل الشوائب. ينفع ماسك للوش والجسم والشعر، وبيدي البشرة نضارة ونعومة واضحة.',
  '100% natural Moroccan Ghassoul clay. It tightens pores, absorbs excess oil and draws out impurities. Use it as a mask for face, body and hair for a visibly fresh, soft glow.',
  'اخلطي ملعقة طمي مع مية ورد لحد ما يبقى عجينة ناعمة، حطيه ١٠-١٥ دقيقة واشطفيه بمية فاترة.',
  'Mix a spoonful with rose water into a smooth paste, apply for 10–15 minutes, then rinse with lukewarm water.',
  'طين غاسول مغربي طبيعي ١٠٠٪.', '100% natural Moroccan Ghassoul clay.',
  '٢٠٠ جم', '200 g',
  150, null, 50, true, 2
),
(
  'white-henna',
  (select id from public.categories where slug = 'natural-skincare'),
  'حنة بيضاء', 'White Henna',
  'سر التفتيح والنعومة في الخلطات المغربية', 'The Moroccan secret for brightening and softness',
  'الحنة البيضاء المغربية بتوحد لون البشرة وبتفتح الأماكن الغامقة بالتدريج، وبتسيب الجسم ناعم ومنتعش. مثالية قبل المناسبات والعرايس.',
  'Moroccan white henna gently evens out skin tone and gradually brightens darker areas, leaving your body soft and refreshed. Perfect before special occasions and for brides.',
  'اخلطيها بمية ورد أو زبادي، افرديها على البشرة بعد التقشير، سيبيها ١٥ دقيقة واشطفيها.',
  'Mix with rose water or yogurt, apply after exfoliation, leave for 15 minutes and rinse.',
  'أعشاب مغربية مطحونة، نشا الأرز، مستخلصات طبيعية.', 'Ground Moroccan herbs, rice starch, natural extracts.',
  '١٥٠ جم', '150 g',
  160, 140, 40, true, 3
),
(
  'moroccan-exfoliating-glove',
  (select id from public.categories where slug = 'hammam-tools'),
  'ليفة مغربية', 'Moroccan Exfoliating Glove',
  'الكيسة الأصلية لتقشير يجدد بشرتك', 'The original kessa glove for renewed skin',
  'الليفة المغربية (الكيسة) الأصلية بتشيل الجلد الميت بلطف وبتنشط الدورة الدموية. خامتها متينة وبتعيش معاكي كتير، وهي الخطوة اللي بتفرق في أي حمام مغربي.',
  'The original Moroccan kessa glove removes dead skin gently and boosts circulation. Durable fabric made to last — the step that makes all the difference in a hammam.',
  'بعد الصابون المغربي، البسي الليفة وادعكي جسمك بحركات طولية لحد ما الجلد الميت يطلع.',
  'After the black soap, put on the glove and scrub in long strokes until dead skin rolls off.',
  'نسيج فسكوز مغربي خشن.', 'Coarse Moroccan viscose fabric.',
  'مقاس واحد', 'One size',
  120, null, 80, false, 4
),
(
  'dalaka',
  (select id from public.categories where slug = 'moroccan-hammam'),
  'دلكة', 'Dalaka',
  'الدلكة السودانية-المغربية لبشرة ناعمة وريحة تجنن', 'Traditional dalaka scrub for silky skin and a gorgeous scent',
  'الدلكة الأصلية بخلطة أعشاب وروايح عطرية، بتقشر بلطف وبتسيب البشرة ناعمة ومشدودة وريحتها حلوة لساعات. طقس جمال تراثي لكل عروسة ولكل ست بتحب تدلع نفسها.',
  'Authentic dalaka with a blend of herbs and aromatic scents. It gently exfoliates, leaving skin smooth, firm and beautifully scented for hours — a heritage beauty ritual for brides and every woman who loves to pamper herself.',
  'رطبي الدلكة بشوية زيت أو مية، ادعكي بيها جسمك بحركات دائرية لحد ما تقشر، وبعدين اشطفي.',
  'Moisten with a little oil or water, massage onto the body in circular motions until it rolls, then rinse.',
  'دقيق، أعشاب عطرية، صندل، مسك، زيوت طبيعية.', 'Flour, aromatic herbs, sandalwood, musk, natural oils.',
  '٢٥٠ جم', '250 g',
  200, 175, 35, true, 5
)
on conflict (slug) do nothing;

-- =====================================================================
-- MAKE YOURSELF AN ADMIN
-- 1) Supabase Dashboard → Authentication → Users → "Add user"
--    (email + password, tick "Auto Confirm User").
-- 2) Run (replace the email):
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'you@example.com'
--   on conflict do nothing;
-- =====================================================================
