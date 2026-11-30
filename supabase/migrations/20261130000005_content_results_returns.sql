-- =====================================================================
-- Dalaa Beauty — final product content, "Dalaa package", returns policy,
-- and customer results gallery. Safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Customer results (photos managed from the dashboard)
-- ---------------------------------------------------------------------
create table if not exists public.client_results (
  id           uuid primary key default gen_random_uuid(),
  image_url    text not null check (image_url ~* '^https?://'),
  storage_path text,
  caption_ar   text check (char_length(caption_ar) <= 300),
  caption_en   text check (char_length(caption_en) <= 300),
  sort_order   int not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists client_results_active_sort_idx on public.client_results (is_active, sort_order, created_at desc);

alter table public.client_results enable row level security;
drop policy if exists "client results public read" on public.client_results;
create policy "client results public read" on public.client_results
  for select using (is_active or (select public.is_admin()));
drop policy if exists "client results admin insert" on public.client_results;
create policy "client results admin insert" on public.client_results
  for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "client results admin update" on public.client_results;
create policy "client results admin update" on public.client_results
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "client results admin delete" on public.client_results;
create policy "client results admin delete" on public.client_results
  for delete to authenticated using ((select public.is_admin()));

grant select on public.client_results to anon, authenticated;
grant insert, update, delete on public.client_results to authenticated;

-- ---------------------------------------------------------------------
-- 2. Returns & exchange policy (editable in Settings)
-- ---------------------------------------------------------------------
alter table public.store_settings add column if not exists returns_policy_ar text check (char_length(returns_policy_ar) <= 4000);
alter table public.store_settings add column if not exists returns_policy_en text check (char_length(returns_policy_en) <= 4000);
update public.store_settings set
  returns_policy_ar = coalesce(returns_policy_ar,
'المنتجات دي للعناية الشخصية، عشان كده مش بنقبل استرجاع أو استبدال بعد فتح المنتج أو استخدامه، حفاظًا على صحة كل عميلة.

لو وصلك منتج تالف أو مكسور أو غير اللي طلبتيه، ابعتيلي صورة أو فيديو خلال ٢٤ ساعة من الاستلام، وهنستبدله أو نرجّعلك فلوسك. مصاريف الشحن على العميلة.'),
  returns_policy_en = coalesce(returns_policy_en,
'These are personal-care products, so we cannot accept returns or exchanges once a product has been opened or used, to protect every customer''s health.

If you receive a damaged, broken or wrong product, send us a photo or video within 24 hours of delivery and we will replace it or refund you. Shipping costs are paid by the customer.')
where id = 1;

-- ---------------------------------------------------------------------
-- 3. Product content & prices
--    price = original price, discount_price = selling price
-- ---------------------------------------------------------------------
update public.products set
  name_ar = 'الصابون المغربي بزيت الزيتون', name_en = 'Moroccan Olive Oil Soap',
  size_ar = '٢٠٠ جم', size_en = '200 g',
  price = 180, discount_price = 150, sort_order = 1, is_active = true,
  short_description_ar = 'لو بتحبي إحساس النعومة اللي بييجي بعد الحمام المغربي، ابدئي من هنا.',
  short_description_en = 'If you love that soft feeling after a Moroccan hammam, start here.',
  description_ar =
'لو بتحبي إحساس النعومة اللي بييجي بعد الحمام المغربي، ابدئي من هنا.

أول ما تاخدي منه بإيدك هتحسي بقوامه التقيل والغني. افرديه على جسمك بعد الشاور الدافي، وسيبيه يجهّز بشرتك لخطوة التقشير. الصابون المغربي بزيت الزيتون بينضّف بشرتك، وبعد ما تشطفيه تشتغلي بالليفة بسهولة أكتر وتستمتعي بملمس ناعم يخليكي تحبي تمرّري إيدك على بشرتك تاني.

جرّبيه مع ليفة كسال خلود الأصلية عشان تعيشي تجربة الحمام المغربي في بيتك.

للجسم فقط.',
  description_en =
'If you love that soft feeling after a Moroccan hammam, start here.

The moment you scoop some up, you will feel its thick, rich texture. Spread it over your body after a warm shower and let it prepare your skin for exfoliation. Moroccan olive oil soap cleanses your skin, and once you rinse it off the glove glides more easily, leaving a smooth feel you will want to touch again.

Try it with the original Kessal Kholoud glove to enjoy the Moroccan hammam experience at home.

For body use only.',
  usage_ar = 'حطّي معلقتين كبار من الصابون المغربي في طبق صغير، وضيفي شوية ميّه دافية وقلّبي لحد ما الصابون يدوب ويبقى سهل الفرد. وزّعيه على جسمك المبلول واعملي مساج خفيف من ١٠ لـ١٥ دقيقة، وبعدها اشطفيه كويس.',
  usage_en = 'Put two tablespoons of Moroccan soap in a small bowl, add a little warm water and stir until it melts and spreads easily. Apply it to your wet body with a light massage for 10–15 minutes, then rinse well.',
  ingredients_ar = null, ingredients_en = null
where slug = 'moroccan-olive-oil-soap';

update public.products set
  name_ar = 'ليفة كسال خلود الأصلية', name_en = 'Original Kessal Kholoud Exfoliating Glove',
  size_ar = null, size_en = null,
  price = 170, discount_price = 145, sort_order = 2, is_active = true,
  short_description_ar = 'الخطوة اللي بتستنيها في الحمام المغربي: ملمس أنعم بعد الشاور.',
  short_description_en = 'The step you look forward to in a Moroccan hammam: softer skin after the shower.',
  description_ar =
'عارفة إحساس لما تمرّري إيدك على دراعك بعد الشاور وتلاقي ملمسه أنعم؟ دي الخطوة اللي بتستنيها في الحمام المغربي.

كسال خلود الأصلية بخامة قماشية ناعمة تساعدك تشيلي الجلد الميت بتمريرات خفيفة. بعد ما تشطفي الصابون المغربي، بلّلي الليفة واعصريها ومرّريها برفق على جسمك. جرّبيها على الكوع والركبة وعلى الجسم بالكامل، وهنا هتحبي تلاحظي فرق الملمس.

للجسم فقط.',
  description_en =
'You know that feeling when you run your hand over your arm after a shower and it feels softer? That is the step you look forward to in a Moroccan hammam.

The original Kessal Kholoud glove has a soft fabric texture that helps remove dead skin with light strokes. After rinsing off the Moroccan soap, wet the glove, wring it out and glide it gently over your body. Try it on elbows, knees and your whole body — that is where you will notice the difference in texture.

For body use only.',
  usage_ar = 'انقعي الليفة في ميّه دافية. بعد ما تشطفي الصابون كويس، مرّري الليفة برفق على جسمك بحركات خفيفة من فوق لتحت لإزالة الجلد الميت.',
  usage_en = 'Soak the glove in warm water. After rinsing off the soap well, glide the glove gently over your body with light top-to-bottom strokes to remove dead skin.',
  ingredients_ar = null, ingredients_en = null
where slug = 'moroccan-exfoliating-glove';

update public.products set
  name_ar = 'طمي الشرفاء المغربي «الغاسول»', name_en = 'Moroccan Al-Shorafaa Clay (Ghassoul)',
  size_ar = '١٠٠ جم', size_en = '100 g',
  price = 120, discount_price = 95, sort_order = 3, is_active = true,
  short_description_ar = 'كام دقيقة لنفسك وبشرة شكلها فريش: اعملي ماسك الغاسول.',
  short_description_en = 'A few minutes for yourself and fresh-looking skin: make a Ghassoul mask.',
  description_ar =
'لما تحبي تاخدي لكِ كام دقيقة وتطلعي منها ببشرة شكلها فريش، اعملي ماسك الغاسول.

طمي الشرفاء الأصلي بيساعد يمتص الدهون الزايدة من سطح البشرة، وبعد الشطف بيسيب إحساس بالنضافة والانتعاش. دلّعي بيه وشك في يوم عادي، أو خصّصي له خطوة في حمامك المغربي للجسم كله.

للوجه والجسم.',
  description_en =
'When you want a few minutes to yourself and to come out with fresh-looking skin, make a Ghassoul mask.

Original Al-Shorafaa clay helps absorb excess oil from the skin''s surface and leaves a clean, refreshed feeling after rinsing. Pamper your face with it on an ordinary day, or give it its own step in your Moroccan hammam for the whole body.

For face and body.',
  usage_ar = 'اخلطي الطمي بميّه ورد، أو زبادي، أو زبادي مع شوية ميّه ورد. قلّبي لحد ما القوام يبقى سهل الفرد، ووزّعيه على جسمك، وبعدها اشطفيه بميّه دافية.',
  usage_en = 'Mix the clay with rose water, yogurt, or yogurt with a little rose water. Stir until it spreads easily, apply it to your body, then rinse with warm water.',
  ingredients_ar = null, ingredients_en = null
where slug = 'moroccan-clay';

update public.products set
  name_ar = 'الحنة البيضاء', name_en = 'White Henna',
  size_ar = '١٠٠ جم', size_en = '100 g',
  price = 130, discount_price = 100, sort_order = 4, is_active = true,
  short_description_ar = 'ماسك يكمّل حمامك المغربي ويسيب بشرتك بملمس أنعم.',
  short_description_en = 'A mask that completes your Moroccan hammam and leaves skin feeling softer.',
  description_ar =
'في أيام بتحبي تطوّلي الشاور شوية وتعملي ماسك لجسمك كمان. الحنة البيضاء من دلع معمولة للحظة دي.

ماسك يكمّل حمامك المغربي ويسيّب بشرتك بملمس أنعم ومظهر أنضر بعد الشطف. جرّبيه خصوصًا على الكوع والركبة، وختمي بعدها بزبدة الجسم عشان تستمتعي بإحساس النعومة والترطيب مع بعض.',
  description_en =
'Some days you want to take a longer shower and treat your body to a mask too. Dalaa white henna is made for that moment.

A mask that completes your Moroccan hammam and leaves your skin feeling softer and looking fresher after rinsing. Try it especially on elbows and knees, then finish with the body butter to enjoy softness and moisture together.',
  usage_ar = 'اخلطي الحنة البيضاء بميّه ورد، أو زبادي، أو زبادي مع شوية ميّه ورد، لحد ما يبقى عندك ماسك سهل الفرد. وزّعيه على جسمك، وسيبيه ١٠ دقايق، وبعدها اشطفيه كويس.',
  usage_en = 'Mix the white henna with rose water, yogurt, or yogurt with a little rose water until you have an easy-to-spread mask. Apply it to your body, leave it for 10 minutes, then rinse well.',
  ingredients_ar = null, ingredients_en = null
where slug = 'white-henna';

update public.products set
  name_ar = 'الدلكة بالزيوت المرطبة للبشرة', name_en = 'Dalaka with Moisturizing Oils',
  size_ar = '٢٠٠ جم', size_en = '200 g',
  price = 200, discount_price = 170, sort_order = 5, is_active = true,
  short_description_ar = 'أكتر خطوة مريحة في الحمام المغربي، بزيوت مرطبة للبشرة.',
  short_description_en = 'The most relaxing step of the Moroccan hammam, with moisturizing oils.',
  description_ar =
'بعد التقشير، خدي وقتك مع أكتر خطوة مريحة في الحمام المغربي.

وزّعي دلكة دلع على جسمك ودلّكي بحركات هادية، خصوصًا على الساقين والدراعين. الزيوت المرطبة فيها بتسيب بشرتك بملمس طري بعد الشطف. دي الخطوة اللي تخليكي تستني يوم الحمام المغربي عشان تاخدي لكِ شوية وقت على مهلك.

للجسم فقط.',
  description_en =
'After exfoliating, take your time with the most relaxing step of the Moroccan hammam.

Spread Dalaa dalaka over your body and massage with calm movements, especially on the legs and arms. Its moisturizing oils leave your skin feeling supple after rinsing. This is the step that makes you look forward to hammam day — a little time just for you, at your own pace.

For body use only.',
  usage_ar = 'بعد شطف الحنة البيضاء، وزّعي الدلكة على جسمك ودلّكيه بلطف لمدة ١٠ دقايق، وبعدها اشطفيها. الزيوت اللي فيها بتساعد على ترطيب البشرة.',
  usage_en = 'After rinsing off the white henna, spread the dalaka over your body and massage gently for 10 minutes, then rinse. Its oils help moisturize the skin.',
  ingredients_ar = null, ingredients_en = null
where slug = 'dalaka';

update public.products set
  name_ar = 'زبدة الجسم للترطيب', name_en = 'Moisturizing Body Butter',
  size_ar = '١٠٠ جم', size_en = '100 g',
  price = 170, discount_price = 145, sort_order = 6, is_active = true,
  short_description_ar = 'آخر لمسة ترطيب بعد الشاور: بشرة طرية وناعمة لما تلمسيها.',
  short_description_en = 'The final touch of moisture after the shower: soft, supple skin.',
  description_ar =
'أول ما تطلعي من الشاور وتلفّي الفوطة حواليكي، دي اللحظة اللي هتحبي فيها زبدة دلع.

خدي كمية صغيرة من الزبدة الغنية ووزّعيها على جسمك، خصوصًا الساقين والكوع والركبة. بترطّب الأماكن الجافة وتسيب بشرتك طرية وناعمة لما تلمسيها. حلوة كآخر خطوة في الحمام المغربي، وحلوة بعد الشاور العادي كمان.

للجسم فقط.',
  description_en =
'The moment you step out of the shower and wrap your towel around you — that is when you will love Dalaa body butter.

Take a small amount of the rich butter and spread it over your body, especially legs, elbows and knees. It moisturizes dry areas and leaves your skin soft and supple to the touch. Lovely as the last step of a Moroccan hammam, and just as lovely after an everyday shower.

For body use only.',
  usage_ar = 'نشّفي جسمك بالطبطبة، ووزّعي الزبدة على بشرتك وهي لسه رطبة شوية.',
  usage_en = 'Pat your body dry, then spread the butter over your skin while it is still slightly damp.',
  ingredients_ar = null, ingredients_en = null
where slug = 'body-butter';

-- ---------------------------------------------------------------------
-- 4. "Dalaa package": all 6 products, 645 instead of 800
-- ---------------------------------------------------------------------
update public.packages set slug = 'dalaa-package'
 where slug = 'moroccan-hammam-kit'
   and not exists (select 1 from public.packages where slug = 'dalaa-package');

insert into public.packages (slug, name_ar, name_en, description_ar, description_en, price, compare_at_price, is_featured, is_active, sort_order)
values (
  'dalaa-package', 'باكدج دلع', 'Dalaa Package',
'لو نفسك تعملي حمام مغربي في البيت من أول خطوة لآخرها، افتحي بوكس دلع وابدئي.

جواه الصابون المغربي بزيت الزيتون وليفة كسال خلود الأصلية للتنضيف والتقشير، وطمي الشرفاء والحنة البيضاء للماسك، والدلكة للمساج، وزبدة الجسم لآخر لمسة ترطيب.

اطلبي الست منتجات بـ٦٤٥ جنيه ووفّري ١٥٥ جنيه عن شرائهم بالقطعة.

دلع | من حقك الدلع',
'If you have been wanting a Moroccan hammam at home from the first step to the last, open the Dalaa box and begin.

Inside: Moroccan olive oil soap and the original Kessal Kholoud glove for cleansing and exfoliating, Al-Shorafaa clay and white henna for masks, dalaka for massage, and body butter for the final touch of moisture.

Get all six products for EGP 645 and save EGP 155 compared to buying them individually.

Dalaa | You deserve to be pampered',
  645, 800, true, true, 1
)
on conflict (slug) do update set
  name_ar = excluded.name_ar, name_en = excluded.name_en,
  description_ar = excluded.description_ar, description_en = excluded.description_en,
  price = excluded.price, compare_at_price = excluded.compare_at_price,
  is_featured = true, is_active = true;

delete from public.package_items
 where package_id = (select id from public.packages where slug = 'dalaa-package');
insert into public.package_items (package_id, product_id, quantity)
select k.id, p.id, 1
  from public.packages k
  join public.products p on p.slug in ('moroccan-olive-oil-soap', 'moroccan-exfoliating-glove', 'moroccan-clay',
                                       'white-henna', 'dalaka', 'body-butter')
 where k.slug = 'dalaa-package';
