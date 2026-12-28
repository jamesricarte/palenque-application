SET session_replication_role = replica;

--
-- PostgreSQL database dump
--

-- Dumped from database version 17.6
-- Dumped by pg_dump version 18.1 (Postgres.app)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: -
--

INSERT INTO "auth"."users" ("instance_id", "id", "aud", "role", "email", "encrypted_password", "email_confirmed_at", "invited_at", "confirmation_token", "confirmation_sent_at", "recovery_token", "recovery_sent_at", "email_change_token_new", "email_change", "email_change_sent_at", "last_sign_in_at", "raw_app_meta_data", "raw_user_meta_data", "is_super_admin", "created_at", "updated_at", "phone", "phone_confirmed_at", "phone_change", "phone_change_token", "phone_change_sent_at", "email_change_token_current", "email_change_confirm_status", "banned_until", "reauthentication_token", "reauthentication_sent_at", "is_sso_user", "deleted_at", "is_anonymous") VALUES
	('00000000-0000-0000-0000-000000000000', '0a87b27f-8435-4bac-9745-d41da2675ad5', 'authenticated', 'authenticated', NULL, '$2a$10$Usq1YAOFcCCf7lyx2qptou.8C3mEhOwheODEZaZzoxkYRRKGT2tOW', NULL, NULL, '', '2026-12-06 15:11:06.780935+00', '', NULL, '', '', NULL, '2026-12-06 15:11:11.884086+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "0a87b27f-8435-4bac-9745-d41da2675ad5", "email_verified": false, "phone_verified": false}', NULL, '2026-12-06 15:09:45.963396+00', '2026-12-06 16:57:10.940263+00', '639160000000', '2026-12-06 15:11:11.879673+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '70089765-9427-42a1-9375-af773c4c7594', 'authenticated', 'authenticated', NULL, '$2a$10$.cImRQjhmblKy.1H/AzFNeHvdZs854Lr9Mx3nbVQqzGz4eGjwo1g.', NULL, NULL, '', '2026-12-14 09:40:38.690096+00', '', NULL, '', '', NULL, '2026-12-14 09:40:42.887477+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "70089765-9427-42a1-9375-af773c4c7594", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:37:16.209762+00', '2026-12-14 09:40:42.889841+00', '639190000003', '2026-12-14 09:40:42.883745+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'authenticated', 'authenticated', NULL, '$2a$10$MQ00.Mf3SRGlnvMvSDWt8uLLG74EpHR4rLV0CtQA7IkzKSl99SKny', NULL, NULL, '', '2026-12-14 09:44:06.321683+00', '', NULL, '', '', NULL, '2026-12-14 09:44:10.273803+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "76dbbdd6-cae3-446e-8755-d96a7df4a507", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:50:58.150478+00', '2026-12-14 09:44:10.276178+00', '639210000005', '2026-12-14 09:44:10.269858+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'authenticated', 'authenticated', NULL, '$2a$10$JBXuOIMQ3ttQWwGhoUjRLeaSH2cs6KbmlhajJ2LBQR1yIiiyq2Cga', NULL, NULL, '', '2026-12-14 09:41:57.328358+00', '', NULL, '', '', NULL, '2026-12-14 09:42:01.468115+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "e4beb2b3-d335-4f02-bd4b-76fcf3e6539c", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:35:13.64232+00', '2026-12-14 09:42:01.470195+00', '639170000001', '2026-12-14 09:42:01.465453+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '910c080c-64de-42dd-a109-69eb70b72b3b', 'authenticated', 'authenticated', NULL, '$2a$10$HfTmMM7D9/qC2bkjUsSm2e0dBc2I7inMjnUW9SItY269ZDpN5MFM2', NULL, NULL, '', '2026-12-14 09:35:54.655184+00', '', NULL, '', '', NULL, '2026-12-14 09:35:59.02437+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "910c080c-64de-42dd-a109-69eb70b72b3b", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:35:57.628638+00', '2026-12-14 09:35:59.027137+00', '639180000002', '2026-12-14 09:35:59.021182+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'authenticated', 'authenticated', NULL, '$2a$10$fKwsFKLwCvvaF8fANbfte.iHyAMxO.DTcYtX1TqlYw6NPdjXQCmPG', NULL, NULL, '', '2026-12-14 09:42:51.198855+00', '', NULL, '', '', NULL, '2026-12-14 09:42:55.676776+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "ac5303f8-82f4-45bb-91cf-9ecfaa950ffc", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:49:55.768646+00', '2026-12-14 09:42:55.679096+00', '639200000004', '2026-12-14 09:42:55.673055+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '81271431-1395-41dc-bd66-d2d833f4ad77', 'authenticated', 'authenticated', NULL, '$2a$10$vXpt10WkReiuxAyeSWd0J.SZzaUCb.qqy2AawBV4vP66HosAvJJtW', NULL, NULL, '', '2026-12-14 09:44:52.145489+00', '', NULL, '', '', NULL, '2026-12-14 09:44:56.250893+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "81271431-1395-41dc-bd66-d2d833f4ad77", "email_verified": false, "phone_verified": false}', NULL, '2026-12-13 04:08:34.20702+00', '2026-12-14 09:44:56.253171+00', '639220000006', '2026-12-14 09:44:56.246914+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '2934b873-6abb-40ff-a417-cbf28b66ad89', 'authenticated', 'authenticated', NULL, '$2a$10$vY1d4jLsT8C6HqNs6N/NnOxT0jqvOoLRqgEUNB7AeDvBIBnC6qwb.', NULL, NULL, '', '2026-12-27 15:51:37.829499+00', '', NULL, '', '', NULL, '2026-12-27 15:51:40.603836+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "2934b873-6abb-40ff-a417-cbf28b66ad89", "email_verified": false, "phone_verified": false}', NULL, '2026-12-27 15:48:38.927845+00', '2026-12-27 15:51:40.607424+00', '639230000007', '2026-12-27 15:51:40.599206+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '272665d7-8619-4996-a06b-ab1a7049b58a', 'authenticated', 'authenticated', NULL, '$2a$10$KyYsIZg7t3tV7wGOZ4Jta.QK9bMl.CTnTFga6eNVINkOTbhBDYsJq', NULL, NULL, '', '2026-12-27 15:53:03.868817+00', '', NULL, '', '', NULL, '2026-12-27 15:53:06.093557+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "272665d7-8619-4996-a06b-ab1a7049b58a", "email_verified": false, "phone_verified": false}', NULL, '2026-12-27 15:50:30.772649+00', '2026-12-27 15:53:06.098273+00', '639250000009', '2026-12-27 15:53:06.091606+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', 'aedd98b3-43fd-4024-bdfd-e13e39321d9d', 'authenticated', 'authenticated', NULL, '$2a$10$.es7I7cxKsppF3v/7J4Zvul1Z1nrA9.prrpgRiMyMwWTp9ckrGRGC', NULL, NULL, '', '2026-12-27 15:52:37.204321+00', '', NULL, '', '', NULL, '2026-12-27 15:52:39.291224+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "aedd98b3-43fd-4024-bdfd-e13e39321d9d", "email_verified": false, "phone_verified": false}', NULL, '2026-12-27 15:49:42.118038+00', '2026-12-27 15:52:39.294224+00', '639240000008', '2026-12-27 15:52:39.287146+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false);


--
-- Data for Name: identities; Type: TABLE DATA; Schema: auth; Owner: -
--

INSERT INTO "auth"."identities" ("provider_id", "user_id", "identity_data", "provider", "last_sign_in_at", "created_at", "updated_at", "id") VALUES
	('e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', '{"sub": "e4beb2b3-d335-4f02-bd4b-76fcf3e6539c", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:35:13.64747+00', '2026-12-05 07:35:13.647516+00', '2026-12-05 07:35:13.647516+00', '7617959a-04c5-432d-bd08-fb18153ed5c9'),
	('910c080c-64de-42dd-a109-69eb70b72b3b', '910c080c-64de-42dd-a109-69eb70b72b3b', '{"sub": "910c080c-64de-42dd-a109-69eb70b72b3b", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:35:57.631966+00', '2026-12-05 07:35:57.631992+00', '2026-12-05 07:35:57.631992+00', '130de61c-68bd-45f2-82ad-50cfd5970e98'),
	('70089765-9427-42a1-9375-af773c4c7594', '70089765-9427-42a1-9375-af773c4c7594', '{"sub": "70089765-9427-42a1-9375-af773c4c7594", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:37:16.213283+00', '2026-12-05 07:37:16.21331+00', '2026-12-05 07:37:16.21331+00', '0548d8d4-889e-41a9-8b76-3936454bcdd6'),
	('ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', '{"sub": "ac5303f8-82f4-45bb-91cf-9ecfaa950ffc", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:49:55.772662+00', '2026-12-05 07:49:55.77272+00', '2026-12-05 07:49:55.77272+00', '06ef7290-a5fd-47b8-9b3e-4a133f013a70'),
	('76dbbdd6-cae3-446e-8755-d96a7df4a507', '76dbbdd6-cae3-446e-8755-d96a7df4a507', '{"sub": "76dbbdd6-cae3-446e-8755-d96a7df4a507", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:50:58.154614+00', '2026-12-05 07:50:58.154657+00', '2026-12-05 07:50:58.154657+00', '42ee9fb8-04d2-4e4e-b76f-90a48f392242'),
	('0a87b27f-8435-4bac-9745-d41da2675ad5', '0a87b27f-8435-4bac-9745-d41da2675ad5', '{"sub": "0a87b27f-8435-4bac-9745-d41da2675ad5", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-06 15:09:45.968501+00', '2026-12-06 15:09:45.968531+00', '2026-12-06 15:09:45.968531+00', 'f3fc00a2-fbdd-4c33-815d-8eb71f676b6d'),
	('81271431-1395-41dc-bd66-d2d833f4ad77', '81271431-1395-41dc-bd66-d2d833f4ad77', '{"sub": "81271431-1395-41dc-bd66-d2d833f4ad77", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-13 04:08:34.211636+00', '2026-12-13 04:08:34.211662+00', '2026-12-13 04:08:34.211662+00', 'f7079cba-b83f-4ce8-9675-90a5cc88a530'),
	('2934b873-6abb-40ff-a417-cbf28b66ad89', '2934b873-6abb-40ff-a417-cbf28b66ad89', '{"sub": "2934b873-6abb-40ff-a417-cbf28b66ad89", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-27 15:48:38.929748+00', '2026-12-27 15:48:38.92978+00', '2026-12-27 15:48:38.92978+00', '7775cf05-df1e-4b0b-8ae8-3fb476698c84'),
	('aedd98b3-43fd-4024-bdfd-e13e39321d9d', 'aedd98b3-43fd-4024-bdfd-e13e39321d9d', '{"sub": "aedd98b3-43fd-4024-bdfd-e13e39321d9d", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-27 15:49:42.121155+00', '2026-12-27 15:49:42.121197+00', '2026-12-27 15:49:42.121197+00', '90609b4f-ffc5-4aa5-a1c1-67452748218b'),
	('272665d7-8619-4996-a06b-ab1a7049b58a', '272665d7-8619-4996-a06b-ab1a7049b58a', '{"sub": "272665d7-8619-4996-a06b-ab1a7049b58a", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-27 15:50:30.774883+00', '2026-12-27 15:50:30.774917+00', '2026-12-27 15:50:30.774917+00', '3915c4cd-8ddb-49e6-a8bb-313ee3e424aa');


--
-- Data for Name: address_types; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."address_types" ("id", "code", "display_name", "applicable_to") VALUES
	(1, 'home', 'Home', 'user'),
	(2, 'work', 'Work', 'user'),
	(3, 'other', 'Other', 'both'),
	(4, 'pickup', 'Pickup Address', 'vendor'),
	(5, 'return', 'Return Address', 'vendor'),
	(6, 'store', 'Store Location', 'vendor');


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."users" ("status", "user_id", "first_name", "last_name", "email", "delivery_address", "phone", "profile_image_path", "birth_date") VALUES
	('active', '0a87b27f-8435-4bac-9745-d41da2675ad5', 'Admin', 'Admin', NULL, NULL, '+639160000000', NULL, NULL),
	('active', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'Mariel', 'Villanueva', NULL, NULL, '+639170000001', 'profile-images/e4beb2b3-d335-4f02-bd4b-76fcf3e6539c/1797240912403.jpeg', '1987-05-14'),
	('active', '910c080c-64de-42dd-a109-69eb70b72b3b', 'Jomar', 'Bautista', NULL, NULL, '+639180000002', 'profile-images/910c080c-64de-42dd-a109-69eb70b72b3b/1797241013370.jpeg', '1984-08-23'),
	('active', '70089765-9427-42a1-9375-af773c4c7594', 'Rica', 'Manalo', NULL, NULL, '+639190000003', 'profile-images/70089765-9427-42a1-9375-af773c4c7594/1797241273121.jpeg', '1981-11-09'),
	('active', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'John', 'Mendoza', NULL, NULL, '+639200000004', 'profile-images/ac5303f8-82f4-45bb-91cf-9ecfaa950ffc/1797241423899.jpeg', NULL),
	('active', '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'Mark', 'Garcia', NULL, NULL, '+639210000005', 'profile-images/76dbbdd6-cae3-446e-8755-d96a7df4a507/1797241470769.jpeg', NULL),
	('active', '81271431-1395-41dc-bd66-d2d833f4ad77', 'Camille', 'Dizon', NULL, NULL, '+639220000006', 'profile-images/81271431-1395-41dc-bd66-d2d833f4ad77/1797241534399.jpeg', NULL),
	('active', '2934b873-6abb-40ff-a417-cbf28b66ad89', 'Adrian', 'Mercado', NULL, NULL, '+639230000007', 'profile-images/2934b873-6abb-40ff-a417-cbf28b66ad89/1798386570197-huv7xdacfj.jpg', NULL),
	('active', 'aedd98b3-43fd-4024-bdfd-e13e39321d9d', 'Renzo', 'Aguilar', NULL, NULL, '+639240000008', 'profile-images/aedd98b3-43fd-4024-bdfd-e13e39321d9d/1798386609026-uqfst3n3k8f.jpg', NULL),
	('active', '272665d7-8619-4996-a06b-ab1a7049b58a', 'Paolo', 'Navarro', NULL, NULL, '+639250000009', 'profile-images/272665d7-8619-4996-a06b-ab1a7049b58a/1798386658636-qnx51svydw.jpg', NULL);


--
-- Data for Name: addresses; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."addresses" ("id", "owner_type", "owner_id", "address_type_id", "street_address", "barangay", "city", "province", "postal_code", "coordinates", "is_default", "created_at", "updated_at") VALUES
	(2, 'user', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 1, 'Guyabano Street', 'Bitano', 'Legazpi', 'Albay', '4500', '{"latitude": 13.14923331019239, "longitude": 123.74474689364435}', true, '2026-12-13 04:19:27.787724', '2026-12-13 04:19:27.787724'),
	(3, 'user', '76dbbdd6-cae3-446e-8755-d96a7df4a507', 1, 'Emilio Jacinto Street', 'Estanza', 'Legazpi', 'Albay', '4500', '{"latitude": 13.137946774301767, "longitude": 123.7281208857894}', true, '2026-12-13 04:28:23.367776', '2026-12-13 04:28:23.367776');


--
-- Data for Name: carts; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."carts" ("id", "user_id", "status", "created_at", "updated_at") VALUES
	(1, 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', NULL, '2026-12-13 04:12:47.475717', '2026-12-13 04:12:47.475717'),
	(4, '76dbbdd6-cae3-446e-8755-d96a7df4a507', NULL, '2026-12-13 04:23:19.254902', '2026-12-13 04:23:19.254902'),
	(9, '81271431-1395-41dc-bd66-d2d833f4ad77', NULL, '2026-12-13 04:30:44.808105', '2026-12-13 04:30:44.808105'),
	(10, 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', NULL, '2026-12-13 07:11:18.998292', '2026-12-13 07:11:18.998292');


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."categories" ("id", "name", "image_path") VALUES
	(4, 'Others', NULL),
	(2, 'Fruits', 'category-images/2/2.png'),
	(3, 'Meat', 'category-images/3/3.png'),
	(5, 'Poultry', 'category-images/5/5.png'),
	(7, 'Seafood', 'category-images/7/7.png'),
	(1, 'Eggs', 'category-images/1/1.png'),
	(6, 'Rice & Grains', 'category-images/6/6.png'),
	(8, 'Spices', 'category-images/8/8.png'),
	(9, 'Vegetables', 'category-images/9/9.png')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, image_path = EXCLUDED.image_path;


--
-- Data for Name: markets; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."markets" ("id", "name", "coordinates", "status", "created_at", "updated_at", "image_path", "location_name") VALUES
	(1, 'Legazpi City', '{"latitude": 13.14681, "longitude": 123.75033}', 'open', '2026-03-17 15:00:13', '2026-03-17 15:00:17', 'market-images/1/1.jpg', 'Legazpi Port District, Legazpi City'),
	(2, 'New Albay', '{"latitude":13.139,"longitude":123.743}', 'open', '2026-03-17 15:03:53', '2026-03-17 15:03:54', 'market-images/2/2.jpg', 'Old Albay District, Legazpi City'),
	(3, 'Daraga', '{"latitude": 13.1502, "longitude": 123.7142}', 'open', '2026-03-17 15:09:09', '2026-03-17 15:09:12', 'market-images/3/3.jpg', 'Market Site, Daraga, Albay');


--
-- Data for Name: units; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."units" ("id", "name") VALUES
	(2, '1kg'),
	(4, '500g'),
	(3, '1pc'),
	(1, '1 bundle');


--
-- Data for Name: vendors; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."vendors" ("id", "user_id", "description", "vendor_status", "approved_at", "created_at", "updated_at", "market_id") VALUES
	(3, 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', NULL, 'approved', '2026-12-06 15:16:09.556263', '2026-12-06 15:16:09.556263', '2026-12-06 15:16:09.556263', 1),
	(4, '910c080c-64de-42dd-a109-69eb70b72b3b', NULL, 'approved', '2026-12-06 15:22:15.970738', '2026-12-06 15:22:15.970738', '2026-12-06 15:22:15.970738', 2),
	(5, '70089765-9427-42a1-9375-af773c4c7594', NULL, 'approved', '2026-12-06 15:23:41.120342', '2026-12-06 15:23:41.120342', '2026-12-06 15:23:41.120342', 3);


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."products" ("id", "vendor_id", "name", "category", "price", "unit", "created_at", "image_path", "stock", "status", "description", "allows_portions", "image_paths") VALUES
	(13, 4, 'Whole Dressed Chicken', 5, 200, 2, '2026-12-06 16:39:40.065583+00', 'product-images/vendor-4/b3a3dacc-dde5-4b75-9e0f-4734211cf61c.jpg', 35.000, 'active', NULL, false, '{}'),
	(17, 5, 'Well-Milled Rice', 6, 52, 2, '2026-12-06 16:45:49.47925+00', 'product-images/vendor-5/cdb167bd-691f-4fe3-bd1a-8ce54bdd30e1.jpg', 100.000, 'active', NULL, false, '{}'),
	(19, 5, 'Medium White Eggs', 1, 8, 3, '2026-12-06 16:47:37.565596+00', 'product-images/vendor-5/0d7b86de-7563-4fba-b82e-c719ac940fd2.jpg', 180.000, 'active', NULL, false, '{}'),
	(20, 5, 'Large White Eggs', 1, 9, 3, '2026-12-06 16:48:22.949701+00', 'product-images/vendor-5/06f2a611-c0d2-4f43-b937-1b54c92059e0.jpg', 150.000, 'active', NULL, false, '{}'),
	(7, 3, 'Native Pechay', 9, 80, 2, '2026-12-06 16:32:47.085582+00', 'product-images/vendor-3/c6464a50-bd59-478d-8e70-142249f23b03.jpg', 15.000, 'active', NULL, true, '{}'),
	(9, 3, 'Calamansi', 2, 80, 2, '2026-12-06 16:34:57.163143+00', 'product-images/vendor-3/b89f089c-2936-488d-afff-9dd56b83f28c.jpg', 20.000, 'active', NULL, true, '{}'),
	(16, 4, 'Round Scad (Galunggong)', 7, 240, 2, '2026-12-06 16:42:13.5743+00', 'product-images/vendor-4/22052362-e3eb-45af-b9eb-bece4d1e8479.jpg', 20.000, 'active', NULL, true, '{}'),
	(14, 4, 'Chicken Drumsticks', 5, 220, 2, '2026-12-06 16:40:23.367075+00', 'product-images/vendor-4/3986a440-5997-4fd4-86c7-c87e7f7c8142.jpg', 20.000, 'active', NULL, true, '{}'),
	(12, 4, 'Pork Shoulder (Kasim)', 3, 250, 2, '2026-12-06 16:38:49.519209+00', 'product-images/vendor-4/46347938-1796-4d84-bf3e-bab9c6df0f10.jpg', 25.000, 'active', NULL, true, '{}'),
	(22, 5, 'Garlic (Bawang)', 8, 140, 2, '2026-12-06 16:50:05.663617+00', 'product-images/vendor-5/551e94df-8e6f-48b8-94c1-abdc273cd2cc.jpg', 25.000, 'active', NULL, true, '{}'),
	(21, 5, 'Red Onion (Sibuyas)', 8, 140, 2, '2026-12-06 16:49:18.136189+00', 'product-images/vendor-5/71233b9d-b524-4103-ac35-7751d6ed38d0.jpg', 20.000, 'active', NULL, true, '{}'),
	(5, 3, 'Eggplant (Talong)', 9, 80, 2, '2026-12-06 16:29:45.271473+00', 'product-images/vendor-3/01c1acfd-ac67-4c0d-ab08-fe402ffd244b.jpg', 24.500, 'active', NULL, true, '{}'),
	(18, 5, 'Premium Rice', 6, 58, 2, '2026-12-06 16:46:32.953552+00', 'product-images/vendor-5/7c90e00e-5060-4391-a4a4-b89ffe4b5330.jpg', 78.000, 'active', NULL, false, '{}'),
	(11, 4, 'Pork Belly (Liempo)', 3, 260, 2, '2026-12-06 16:37:56.823164+00', 'product-images/vendor-4/40521ab6-27f6-491a-9ea1-acd04e6b7009.jpg', 29.500, 'active', NULL, true, '{}'),
	(15, 4, 'Milkfish (Bangus)', 7, 200, 2, '2026-12-06 16:41:16.417334+00', 'product-images/vendor-4/7cab309e-b1f9-4121-9bc4-9c8be54f00c8.jpg', 23.000, 'active', NULL, true, '{}'),
	(8, 3, 'Saba Banana', 2, 45, 2, '2026-12-06 16:34:15.645656+00', 'product-images/vendor-3/5e47c0d9-9b63-422f-b8bd-80805329d122.jpg', 33.000, 'active', NULL, true, '{}'),
	(6, 3, 'Tomato', 9, 100, 2, '2026-12-06 16:31:29.549987+00', 'product-images/vendor-3/74e852ff-b31e-42f0-8afd-c0696b049c0f.jpg', 29.000, 'active', NULL, true, '{}'),
	(10, 3, 'Ripe Papaya', 2, 60, 2, '2026-12-06 16:35:46.92692+00', 'product-images/vendor-3/dc7cd8f4-5bd5-46b7-b06c-e1c33a8673fe.jpg', 24.750, 'active', NULL, true, '{}'),
	(23, 3, 'Just test', 2, 80, 2, '2026-12-14 07:21:19.613234+00', NULL, 0.000, 'deleted', NULL, false, '{}'),
	(24, 3, 'Just test', 2, 50, 2, '2026-12-14 07:24:21.5613+00', NULL, 0.000, 'deleted', NULL, false, '{}');


--
-- Data for Name: cart_items; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: country_calling_codes; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."country_calling_codes" ("id", "country_code", "calling_code", "flag_path") VALUES
	(1, 'PH', '+63', 'PH.png')
ON CONFLICT (id) DO UPDATE SET country_code = EXCLUDED.country_code, calling_code = EXCLUDED.calling_code, flag_path = EXCLUDED.flag_path;


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."orders" ("id", "user_id", "order_number", "status", "total_amount", "payment_method", "payment_status", "shipping_address_id", "created_at", "fulfillment", "delivery_fee", "delivery_address_snapshot", "pickup_market_name", "vendor_name_snapshot", "checkout_key", "pickup_date", "pickup_window") VALUES
	(1, 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'ORD-000001', 'pending_payment', 200, 'cash_on_pickup', 'pending', NULL, '2026-12-13 04:14:20.241536', 'pickup', 0, NULL, 'New Albay', 'Jomar Bautista', 'e2858303-0e1e-4a56-9963-0bbff299599b', NULL, NULL),
	(2, 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'ORD-000002', 'pending_payment', 140, 'cash_on_delivery', 'pending', 2, '2026-12-13 04:19:37.521605', 'delivery', 50, '{"city": "Legazpi", "barangay": "Bitano", "province": "Albay", "postal_code": "4500", "street_address": "Guyabano Street"}', 'Legazpi City', 'Mariel Villanueva', 'd6abe8ec-bb51-45ca-82f9-6ca5dee93768', NULL, NULL),
	(3, '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'ORD-000003', 'pending_payment', 116, 'cash_on_pickup', 'pending', NULL, '2026-12-13 04:26:21.093048', 'pickup', 0, NULL, 'Daraga', 'Rica Manalo', '74568777-81ac-4a00-8ef1-92d381e48ea6', NULL, NULL),
	(4, '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'ORD-000004', 'pending_payment', 380, 'cash_on_delivery', 'pending', 3, '2026-12-13 04:28:32.730984', 'delivery', 50, '{"city": "Legazpi", "barangay": "Estanza", "province": "Albay", "postal_code": "4500", "street_address": "Emilio Jacinto Street"}', 'New Albay', 'Jomar Bautista', 'c039504d-f19c-487f-9e65-809f941a7c3a', NULL, NULL),
	(5, '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'ORD-000005', 'pending_payment', 190, 'cash_on_delivery', 'pending', 3, '2026-12-13 04:29:10.495652', 'delivery', 50, '{"city": "Legazpi", "barangay": "Estanza", "province": "Albay", "postal_code": "4500", "street_address": "Emilio Jacinto Street"}', 'Legazpi City', 'Mariel Villanueva', '1ce03471-51a9-42d0-a25a-d791a1b9f27f', NULL, NULL),
	(6, '81271431-1395-41dc-bd66-d2d833f4ad77', 'ORD-000006', 'pending_payment', 15, 'cash_on_pickup', 'pending', NULL, '2026-12-13 04:31:20.18564', 'pickup', 0, NULL, 'Legazpi City', 'Mariel Villanueva', '9bdcc547-59d9-4fdf-b34b-41b616c58891', NULL, NULL);


--
-- Data for Name: rider_profiles; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."rider_profiles" ("user_id", "online", "updated_at", "vehicle", "plate_number", "service_area") VALUES
	('2934b873-6abb-40ff-a417-cbf28b66ad89', false, '2026-12-27 15:52:30.719485+00', NULL, NULL, NULL),
	('aedd98b3-43fd-4024-bdfd-e13e39321d9d', false, '2026-12-27 15:52:45.215366+00', NULL, NULL, NULL),
	('272665d7-8619-4996-a06b-ab1a7049b58a', false, '2026-12-27 15:53:17.257744+00', NULL, NULL, NULL);


--
-- Data for Name: vendor_orders; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."vendor_orders" ("id", "order_id", "vendor_id", "status", "subtotal", "created_at", "actual_pickup_at") VALUES
	(2, 2, 3, 'completed', 90, '2026-12-13 04:19:37.521605', NULL),
	(5, 5, 3, 'completed', 140, '2026-12-13 04:29:10.495652', NULL),
	(6, 6, 3, 'completed', 15, '2026-12-13 04:31:20.18564', NULL),
	(1, 1, 4, 'completed', 200, '2026-12-13 04:14:20.241536', NULL),
	(4, 4, 4, 'completed', 330, '2026-12-13 04:28:32.730984', NULL),
	(3, 3, 5, 'completed', 116, '2026-12-13 04:26:21.093048', NULL);


--
-- Data for Name: deliveries; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: delivery_declines; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."order_items" ("id", "vendor_order_id", "product_id", "product_name", "unit_price", "quantity", "created_at", "category", "unit", "portion_grams") VALUES
	(1, 1, 15, 'Milkfish (Bangus)', 200, 1, '2026-12-13 04:14:20.241536', 'Seafood', '1kg', 1000),
	(2, 2, 5, 'Eggplant (Talong)', 40, 1, '2026-12-13 04:19:37.521605', 'Vegetables', '1kg', 500),
	(3, 2, 6, 'Tomato', 25, 2, '2026-12-13 04:19:37.521605', 'Vegetables', '1kg', 250),
	(4, 3, 18, 'Premium Rice', 58, 2, '2026-12-13 04:26:21.093048', 'Rice & Grains', '1kg', 0),
	(5, 4, 11, 'Pork Belly (Liempo)', 130, 1, '2026-12-13 04:28:32.730984', 'Meat', '1kg', 500),
	(6, 4, 15, 'Milkfish (Bangus)', 100, 2, '2026-12-13 04:28:32.730984', 'Seafood', '1kg', 500),
	(7, 5, 8, 'Saba Banana', 45, 2, '2026-12-13 04:29:10.495652', 'Fruits', '1kg', 1000),
	(8, 5, 6, 'Tomato', 50, 1, '2026-12-13 04:29:10.495652', 'Vegetables', '1kg', 500),
	(9, 6, 10, 'Ripe Papaya', 15, 1, '2026-12-13 04:31:20.18564', 'Fruits', '1kg', 250);


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."roles" ("id", "name") VALUES
	(4, 'rider'),
	(3, 'admin'),
	(2, 'vendor'),
	(1, 'consumer')
ON CONFLICT ("id") DO NOTHING;


--
-- Data for Name: user_roles; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."user_roles" ("user_id", "role_id") VALUES
	('0a87b27f-8435-4bac-9745-d41da2675ad5', 3),
	('e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 2),
	('e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 1),
	('910c080c-64de-42dd-a109-69eb70b72b3b', 2),
	('910c080c-64de-42dd-a109-69eb70b72b3b', 1),
	('70089765-9427-42a1-9375-af773c4c7594', 2),
	('70089765-9427-42a1-9375-af773c4c7594', 1),
	('ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 1),
	('76dbbdd6-cae3-446e-8755-d96a7df4a507', 1),
	('81271431-1395-41dc-bd66-d2d833f4ad77', 1),
	('2934b873-6abb-40ff-a417-cbf28b66ad89', 4),
	('aedd98b3-43fd-4024-bdfd-e13e39321d9d', 4),
	('272665d7-8619-4996-a06b-ab1a7049b58a', 4);


--
-- Data for Name: vendor_applications; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."vendor_applications" ("id", "user_id", "market_id", "description", "status", "reviewed_at", "rejected_reason", "created_at") VALUES
	(1, 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 1, NULL, 'approved', '2026-12-06 15:16:09.556263', NULL, '2026-12-06 15:15:14.666197'),
	(2, '910c080c-64de-42dd-a109-69eb70b72b3b', 2, NULL, 'approved', '2026-12-06 15:22:15.970738', NULL, '2026-12-06 15:21:57.622217'),
	(3, '70089765-9427-42a1-9375-af773c4c7594', 3, NULL, 'approved', '2026-12-06 15:23:41.120342', NULL, '2026-12-06 15:23:32.104959');


--
-- Data for Name: buckets; Type: TABLE DATA; Schema: storage; Owner: -
--

INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES
	('products', 'products', NULL, '2026-03-09 04:05:13.912615+00', '2026-03-09 04:05:13.912615+00', true, false, NULL, NULL, NULL, 'STANDARD'),
	('markets', 'markets', NULL, '2026-03-18 15:18:01.930084+00', '2026-03-18 15:18:01.930084+00', true, false, NULL, NULL, NULL, 'STANDARD'),
	('categories', 'categories', NULL, '2026-04-06 07:27:22.386473+00', '2026-04-06 07:27:22.386473+00', true, false, NULL, NULL, NULL, 'STANDARD'),
	('users', 'users', NULL, '2026-04-08 15:37:15.249892+00', '2026-04-08 15:37:15.249892+00', true, false, NULL, NULL, NULL, 'STANDARD'),
	('country-flags', 'country-flags', NULL, '2026-12-06 15:05:58.462993+00', '2026-12-06 15:05:58.462993+00', true, false, 52428800, '{image/png}', NULL, 'STANDARD')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, owner = EXCLUDED.owner, created_at = EXCLUDED.created_at, updated_at = EXCLUDED.updated_at, public = EXCLUDED.public, avif_autodetection = EXCLUDED.avif_autodetection, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types, owner_id = EXCLUDED.owner_id, type = EXCLUDED.type;


--
-- Name: address_types_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."address_types_id_seq"', 6, true);


--
-- Name: addresses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."addresses_id_seq"', 3, true);


--
-- Name: cart_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."cart_items_id_seq"', 11, true);


--
-- Name: carts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."carts_id_seq"', 11, true);


--
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."categories_id_seq"', 9, true);


--
-- Name: country_calling_codes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."country_calling_codes_id_seq"', 1, true);


--
-- Name: deliveries_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."deliveries_id_seq"', 1, false);


--
-- Name: markets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."markets_id_seq"', 6, true);


--
-- Name: order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."order_items_id_seq"', 20, true);


--
-- Name: orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."orders_id_seq"', 14, true);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."products_id_seq"', 24, true);


--
-- Name: roles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval(
    '"public"."roles_id_seq"',
    GREATEST(
        4,
        (SELECT max(id) FROM public.roles),
        (SELECT last_value FROM public.roles_id_seq)
    ),
    true
);


--
-- Name: units_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."units_id_seq"', 4, true);


--
-- Name: vendor_applications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."vendor_applications_id_seq"', 4, true);


--
-- Name: vendor_orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."vendor_orders_id_seq"', 14, true);


--
-- Name: vendors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."vendors_id_seq"', 15, true);


--
-- PostgreSQL database dump complete
--

RESET ALL;
