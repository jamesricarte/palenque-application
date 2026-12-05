SET session_replication_role = replica;

--
-- PostgreSQL database dump
--

-- \restrict hdOEmjvNyCOsopY8FGWKfqw2UoscCw6zpWL0NLc6lB3pRkyY2BOFi97aSqQULLP

-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.6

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
-- Data for Name: audit_log_entries; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."audit_log_entries" ("instance_id", "id", "payload", "created_at", "ip_address") VALUES
	('00000000-0000-0000-0000-000000000000', '56657150-1a77-4017-9401-6171492a7354', '{"action":"user_confirmation_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"provider":"phone"}}', '2026-12-05 07:35:13.650166+00', ''),
	('00000000-0000-0000-0000-000000000000', '590ab4ea-44c8-4317-9617-8bedc61a1ded', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-05 07:35:17.464259+00', ''),
	('00000000-0000-0000-0000-000000000000', 'c6eb5402-fea7-44d5-b0bb-11b3de35b0e2', '{"action":"logout","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"account"}', '2026-12-05 07:35:47.177215+00', ''),
	('00000000-0000-0000-0000-000000000000', '3d02ca70-0f54-4ef0-9e54-09727859a91c', '{"action":"user_confirmation_requested","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"user","traits":{"provider":"phone"}}', '2026-12-05 07:35:57.63389+00', ''),
	('00000000-0000-0000-0000-000000000000', '92113573-3089-4d91-afa5-b89cd094b548', '{"action":"user_signedup","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-05 07:36:01.708344+00', ''),
	('00000000-0000-0000-0000-000000000000', '81ea52e8-4fc5-4fa8-a24c-6400b671aca5', '{"action":"logout","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"account"}', '2026-12-05 07:36:18.593152+00', ''),
	('00000000-0000-0000-0000-000000000000', 'da2c4d73-46e9-4b3a-9dff-228ed4505ad1', '{"action":"user_confirmation_requested","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"user","traits":{"provider":"phone"}}', '2026-12-05 07:37:16.21521+00', ''),
	('00000000-0000-0000-0000-000000000000', '1d8055bd-82e3-4f08-bee7-2da47147bbc1', '{"action":"user_signedup","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-05 07:37:20.668638+00', ''),
	('00000000-0000-0000-0000-000000000000', '5ec6afe1-a4bb-4acb-8eb9-5b9e839c4dbf', '{"action":"logout","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"account"}', '2026-12-05 07:48:39.914414+00', ''),
	('00000000-0000-0000-0000-000000000000', '24ff5c16-031e-4015-9fdf-5a76f5d3a206', '{"action":"user_confirmation_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"provider":"phone"}}', '2026-12-05 07:49:55.776686+00', ''),
	('00000000-0000-0000-0000-000000000000', '5d635020-9c4b-4ae0-8c57-6825711e7d79', '{"action":"user_signedup","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-05 07:49:59.855903+00', ''),
	('00000000-0000-0000-0000-000000000000', 'af2e9477-5508-4e92-91f7-009ea05a90df', '{"action":"logout","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"account"}', '2026-12-05 07:50:19.400292+00', ''),
	('00000000-0000-0000-0000-000000000000', 'cc46ff83-6084-49b1-9988-1e263da1499e', '{"action":"user_confirmation_requested","actor_id":"76dbbdd6-cae3-446e-8755-d96a7df4a507","actor_username":"639210000005","actor_via_sso":false,"log_type":"user","traits":{"provider":"phone"}}', '2026-12-05 07:50:58.157181+00', ''),
	('00000000-0000-0000-0000-000000000000', '2901e7a1-7676-437a-b4f8-ca321dd2c300', '{"action":"user_signedup","actor_id":"76dbbdd6-cae3-446e-8755-d96a7df4a507","actor_username":"639210000005","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-05 07:51:02.134677+00', ''),
	('00000000-0000-0000-0000-000000000000', '64971320-f734-46dd-bc52-831b6046482a', '{"action":"logout","actor_id":"76dbbdd6-cae3-446e-8755-d96a7df4a507","actor_username":"639210000005","actor_via_sso":false,"log_type":"account"}', '2026-12-05 07:57:06.924148+00', ''),
	('00000000-0000-0000-0000-000000000000', '422ac268-3250-4030-a682-06af419b264e', '{"action":"user_recovery_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-05 07:57:16.789945+00', ''),
	('00000000-0000-0000-0000-000000000000', 'e5ce2ef6-f94d-4579-a673-829a6498ab79', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-05 07:57:21.269641+00', '');


--
-- Data for Name: custom_oauth_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: flow_state; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."users" ("instance_id", "id", "aud", "role", "email", "encrypted_password", "email_confirmed_at", "invited_at", "confirmation_token", "confirmation_sent_at", "recovery_token", "recovery_sent_at", "email_change_token_new", "email_change", "email_change_sent_at", "last_sign_in_at", "raw_app_meta_data", "raw_user_meta_data", "is_super_admin", "created_at", "updated_at", "phone", "phone_confirmed_at", "phone_change", "phone_change_token", "phone_change_sent_at", "email_change_token_current", "email_change_confirm_status", "banned_until", "reauthentication_token", "reauthentication_sent_at", "is_sso_user", "deleted_at", "is_anonymous") VALUES
	('00000000-0000-0000-0000-000000000000', '70089765-9427-42a1-9375-af773c4c7594', 'authenticated', 'authenticated', NULL, '$2a$10$.cImRQjhmblKy.1H/AzFNeHvdZs854Lr9Mx3nbVQqzGz4eGjwo1g.', NULL, NULL, '', '2026-12-05 07:37:16.215653+00', '', NULL, '', '', NULL, '2026-12-05 07:37:20.675223+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "70089765-9427-42a1-9375-af773c4c7594", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:37:16.209762+00', '2026-12-05 07:37:20.677688+00', '639190000003', '2026-12-05 07:37:20.670859+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '910c080c-64de-42dd-a109-69eb70b72b3b', 'authenticated', 'authenticated', NULL, '$2a$10$HfTmMM7D9/qC2bkjUsSm2e0dBc2I7inMjnUW9SItY269ZDpN5MFM2', NULL, NULL, '', '2026-12-05 07:35:57.634763+00', '', NULL, '', '', NULL, '2026-12-05 07:36:01.713501+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "910c080c-64de-42dd-a109-69eb70b72b3b", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:35:57.628638+00', '2026-12-05 07:36:01.716266+00', '639180000002', '2026-12-05 07:36:01.709468+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'authenticated', 'authenticated', NULL, '$2a$10$MQ00.Mf3SRGlnvMvSDWt8uLLG74EpHR4rLV0CtQA7IkzKSl99SKny', NULL, NULL, '', '2026-12-05 07:50:58.157871+00', '', NULL, '', '', NULL, '2026-12-05 07:51:02.138871+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "76dbbdd6-cae3-446e-8755-d96a7df4a507", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:50:58.150478+00', '2026-12-05 07:51:02.141163+00', '639210000005', '2026-12-05 07:51:02.135884+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'authenticated', 'authenticated', NULL, '$2a$10$fKwsFKLwCvvaF8fANbfte.iHyAMxO.DTcYtX1TqlYw6NPdjXQCmPG', NULL, NULL, '', '2026-12-05 07:49:55.777629+00', '', NULL, '', '', NULL, '2026-12-05 07:49:59.862497+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "ac5303f8-82f4-45bb-91cf-9ecfaa950ffc", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:49:55.768646+00', '2026-12-05 07:49:59.865907+00', '639200000004', '2026-12-05 07:49:59.857913+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'authenticated', 'authenticated', NULL, '$2a$10$JBXuOIMQ3ttQWwGhoUjRLeaSH2cs6KbmlhajJ2LBQR1yIiiyq2Cga', NULL, NULL, '', '2026-12-05 07:57:16.79105+00', '', NULL, '', '', NULL, '2026-12-05 07:57:21.274736+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "e4beb2b3-d335-4f02-bd4b-76fcf3e6539c", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:35:13.64232+00', '2026-12-05 07:57:21.277695+00', '639170000001', '2026-12-05 07:57:21.270727+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false);


--
-- Data for Name: identities; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."identities" ("provider_id", "user_id", "identity_data", "provider", "last_sign_in_at", "created_at", "updated_at", "id") VALUES
	('e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', '{"sub": "e4beb2b3-d335-4f02-bd4b-76fcf3e6539c", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:35:13.64747+00', '2026-12-05 07:35:13.647516+00', '2026-12-05 07:35:13.647516+00', '7617959a-04c5-432d-bd08-fb18153ed5c9'),
	('910c080c-64de-42dd-a109-69eb70b72b3b', '910c080c-64de-42dd-a109-69eb70b72b3b', '{"sub": "910c080c-64de-42dd-a109-69eb70b72b3b", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:35:57.631966+00', '2026-12-05 07:35:57.631992+00', '2026-12-05 07:35:57.631992+00', '130de61c-68bd-45f2-82ad-50cfd5970e98'),
	('70089765-9427-42a1-9375-af773c4c7594', '70089765-9427-42a1-9375-af773c4c7594', '{"sub": "70089765-9427-42a1-9375-af773c4c7594", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:37:16.213283+00', '2026-12-05 07:37:16.21331+00', '2026-12-05 07:37:16.21331+00', '0548d8d4-889e-41a9-8b76-3936454bcdd6'),
	('ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', '{"sub": "ac5303f8-82f4-45bb-91cf-9ecfaa950ffc", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:49:55.772662+00', '2026-12-05 07:49:55.77272+00', '2026-12-05 07:49:55.77272+00', '06ef7290-a5fd-47b8-9b3e-4a133f013a70'),
	('76dbbdd6-cae3-446e-8755-d96a7df4a507', '76dbbdd6-cae3-446e-8755-d96a7df4a507', '{"sub": "76dbbdd6-cae3-446e-8755-d96a7df4a507", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:50:58.154614+00', '2026-12-05 07:50:58.154657+00', '2026-12-05 07:50:58.154657+00', '42ee9fb8-04d2-4e4e-b76f-90a48f392242');


--
-- Data for Name: instances; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_clients; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sessions; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."sessions" ("id", "user_id", "created_at", "updated_at", "factor_id", "aal", "not_after", "refreshed_at", "user_agent", "ip", "tag", "oauth_client_id", "refresh_token_hmac_key", "refresh_token_counter", "scopes") VALUES
	('9cc76153-2c31-4687-9be8-6368ba12e961', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', '2026-12-05 07:57:21.274843+00', '2026-12-05 07:57:21.274843+00', NULL, 'aal1', NULL, NULL, 'Expo/1017894 CFNetwork/3860.300.31 Darwin/25.2.0', '172.18.0.1', NULL, NULL, NULL, NULL, NULL);


--
-- Data for Name: mfa_amr_claims; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."mfa_amr_claims" ("session_id", "created_at", "updated_at", "authentication_method", "id") VALUES
	('9cc76153-2c31-4687-9be8-6368ba12e961', '2026-12-05 07:57:21.278171+00', '2026-12-05 07:57:21.278171+00', 'otp', '9028db21-175f-404d-b7a0-078c906a0d3c');


--
-- Data for Name: mfa_factors; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_challenges; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_authorizations; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_client_states; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_consents; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: one_time_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."refresh_tokens" ("instance_id", "id", "token", "user_id", "revoked", "created_at", "updated_at", "parent", "session_id") VALUES
	('00000000-0000-0000-0000-000000000000', 495, '6eiydmlfrazp', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', false, '2026-12-05 07:57:21.276136+00', '2026-12-05 07:57:21.276136+00', NULL, '9cc76153-2c31-4687-9be8-6368ba12e961');


--
-- Data for Name: sso_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: saml_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: saml_relay_states; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sso_domains; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: webauthn_challenges; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: webauthn_credentials; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: address_types; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."address_types" ("id", "code", "display_name", "applicable_to") VALUES
	(1, 'home', 'Home', 'user'),
	(2, 'work', 'Work', 'user'),
	(3, 'other', 'Other', 'both'),
	(4, 'pickup', 'Pickup Address', 'vendor'),
	(5, 'return', 'Return Address', 'vendor'),
	(6, 'store', 'Store Location', 'vendor');


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."users" ("status", "user_id", "first_name", "last_name", "email", "delivery_address", "phone", "profile_image_path", "birth_date") VALUES
	('active', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'Mariel', 'Villanueva', NULL, NULL, '+639170000001', NULL, NULL),
	('active', '910c080c-64de-42dd-a109-69eb70b72b3b', 'Jomar', 'Bautista', NULL, NULL, '+639180000002', NULL, NULL),
	('active', '70089765-9427-42a1-9375-af773c4c7594', 'Rica', 'Manalo', NULL, NULL, '+639190000003', NULL, NULL),
	('active', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'John', 'Mendoza', NULL, NULL, '+639200000004', NULL, NULL),
	('active', '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'Mark', 'Garcia', NULL, NULL, '+639210000005', NULL, NULL);


--
-- Data for Name: addresses; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: carts; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: postgres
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
ON CONFLICT (id) DO UPDATE SET image_path = EXCLUDED.image_path;


--
-- Data for Name: markets; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."markets" ("id", "name", "coordinates", "status", "created_at", "updated_at", "image_path") VALUES
	(1, 'Legazpi City', '{"latitude": 13.14681, "longitude": 123.75033}', 'open', '2026-03-17 15:00:13', '2026-03-17 15:00:17', 'market-images/1/1.jpg'),
	(2, 'New Albay', '{"latitude":13.139,"longitude":123.743}', 'open', '2026-03-17 15:03:53', '2026-03-17 15:03:54', 'market-images/2/2.jpg'),
	(3, 'Daraga', '{"latitude": 13.1502, "longitude": 123.7142}', 'open', '2026-03-17 15:09:09', '2026-03-17 15:09:12', 'market-images/3/3.jpg');


--
-- Data for Name: units; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."units" ("id", "name") VALUES
	(2, '1kg'),
	(4, '500g'),
	(3, '1pc'),
	(1, '1 bundle');


--
-- Data for Name: vendors; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: cart_items; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: country_calling_codes; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."country_calling_codes" ("id", "country_code", "calling_code", "flag_path") VALUES
	(1, 'PH', '+63', 'PH.png')
ON CONFLICT (id) DO UPDATE
SET calling_code = EXCLUDED.calling_code, flag_path = EXCLUDED.flag_path;


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: vendor_orders; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: phone_otps; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."roles" ("id", "name") VALUES
	(1, 'consumer'),
	(2, 'vendor'),
	(3, 'admin');


--
-- Data for Name: user_roles; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: vendor_applications; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: buckets; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--

INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES
	('products', 'products', NULL, '2026-03-09 04:05:13.912615+00', '2026-03-09 04:05:13.912615+00', true, false, NULL, NULL, NULL, 'STANDARD'),
	('markets', 'markets', NULL, '2026-03-18 15:18:01.930084+00', '2026-03-18 15:18:01.930084+00', true, false, NULL, NULL, NULL, 'STANDARD'),
	('categories', 'categories', NULL, '2026-04-06 07:27:22.386473+00', '2026-04-06 07:27:22.386473+00', true, false, NULL, NULL, NULL, 'STANDARD'),
	('users', 'users', NULL, '2026-04-08 15:37:15.249892+00', '2026-04-08 15:37:15.249892+00', true, false, NULL, NULL, NULL, 'STANDARD'),
	('country-flags', 'country-flags', NULL, '2026-12-05 07:32:40.238437+00', '2026-12-05 07:32:40.238437+00', true, false, 52428800, '{image/png}', NULL, 'STANDARD')
ON CONFLICT (id) DO NOTHING;


--
-- Data for Name: buckets_analytics; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: buckets_vectors; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: iceberg_namespaces; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: iceberg_tables; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: objects; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--

INSERT INTO "storage"."objects" ("id", "bucket_id", "name", "owner", "created_at", "updated_at", "last_accessed_at", "metadata", "version", "owner_id", "user_metadata") VALUES
	('cf1696ed-ee89-4849-85f7-b3b18604c88a', 'categories', 'category-images/1/1.png', NULL, '2026-12-05 07:33:25.126569+00', '2026-12-05 07:33:25.126569+00', '2026-12-05 07:33:25.126569+00', '{"eTag": "\"53f96aa88ddfb2e328bbae5f77a53135\"", "size": 217778, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.123Z", "contentLength": 217778, "httpStatusCode": 200}', '06d665c2-94f1-40d4-a0d2-9a0c600bc085', NULL, '{}'),
	('ad002634-6926-4717-a4c0-d5c0d32046ef', 'categories', 'category-images/2/2.png', NULL, '2026-12-05 07:33:25.167759+00', '2026-12-05 07:33:25.167759+00', '2026-12-05 07:33:25.167759+00', '{"eTag": "\"116f09a5c936d1288bc7fbf7b06da536\"", "size": 184881, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.165Z", "contentLength": 184881, "httpStatusCode": 200}', 'e351fea9-537b-4658-844f-a688e8616421', NULL, '{}'),
	('841c3a8d-cd8b-4482-bf93-66bbfe468e33', 'categories', 'category-images/3/3.png', NULL, '2026-12-05 07:33:25.194874+00', '2026-12-05 07:33:25.194874+00', '2026-12-05 07:33:25.194874+00', '{"eTag": "\"394f08a4aa5546328ec1a5406a44247f\"", "size": 251107, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.192Z", "contentLength": 251107, "httpStatusCode": 200}', '6d0f6d0e-7bc4-4b16-b560-d44b3e6b2560', NULL, '{}'),
	('84648d54-1f4f-4f29-82be-fbc3e8f46595', 'categories', 'category-images/5/5.png', NULL, '2026-12-05 07:33:25.21891+00', '2026-12-05 07:33:25.21891+00', '2026-12-05 07:33:25.21891+00', '{"eTag": "\"a9c8d6af987cab805764dcec5d4dc97c\"", "size": 197438, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.216Z", "contentLength": 197438, "httpStatusCode": 200}', '15231c15-c424-44d5-a5ab-7f40ede32be5', NULL, '{}'),
	('d7322831-ae4d-477f-89e7-5e143ed86311', 'categories', 'category-images/6/6.png', NULL, '2026-12-05 07:33:25.24916+00', '2026-12-05 07:33:25.24916+00', '2026-12-05 07:33:25.24916+00', '{"eTag": "\"a6ef9f0263bbd5add42b224a8870764d\"", "size": 325441, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.246Z", "contentLength": 325441, "httpStatusCode": 200}', '46a87b39-7ffd-42ac-bdc8-0f28a8076783', NULL, '{}'),
	('0bb2fe60-fe8a-4913-a706-6166e7acb824', 'categories', 'category-images/7/7.png', NULL, '2026-12-05 07:33:25.275405+00', '2026-12-05 07:33:25.275405+00', '2026-12-05 07:33:25.275405+00', '{"eTag": "\"546a5e9ac452dda99939f0b7e913b940\"", "size": 254139, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.273Z", "contentLength": 254139, "httpStatusCode": 200}', '10f4f3bb-1c1a-4ae9-9719-425ecb3bf07e', NULL, '{}'),
	('bb4fd87d-28c5-463d-b47e-66c1fbb7445a', 'categories', 'category-images/8/8.png', NULL, '2026-12-05 07:33:25.299364+00', '2026-12-05 07:33:25.299364+00', '2026-12-05 07:33:25.299364+00', '{"eTag": "\"aff90d72c5ca4f760431f1da532c6ef6\"", "size": 291569, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.297Z", "contentLength": 291569, "httpStatusCode": 200}', '418894e5-ed15-4bc0-a1d8-d7396b571cf5', NULL, '{}'),
	('f1633cf9-33b2-4fff-a308-4587f5d8350c', 'categories', 'category-images/9/9.png', NULL, '2026-12-05 07:33:25.326199+00', '2026-12-05 07:33:25.326199+00', '2026-12-05 07:33:25.326199+00', '{"eTag": "\"716694f803e636adb06188b6998b92cb\"", "size": 227330, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.324Z", "contentLength": 227330, "httpStatusCode": 200}', 'e00388e2-923a-46e9-a6b7-6505697f253f', NULL, '{}'),
	('c632bef8-1a66-41e1-b2f1-50a7e608258d', 'country-flags', 'PH.png', NULL, '2026-12-05 07:33:01.393877+00', '2026-12-05 07:33:25.34974+00', '2026-12-05 07:33:01.393877+00', '{"eTag": "\"94abb7cb3557f8911b0b01a2df8401d5\"", "size": 465, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.348Z", "contentLength": 465, "httpStatusCode": 200}', '7da05c4c-639e-4362-bdae-9c1a1ae14449', NULL, '{}'),
	('4a3c623e-f5e1-48d4-bfa5-17670efee37d', 'markets', 'market-images/1/1.jpg', NULL, '2026-12-05 07:33:25.381947+00', '2026-12-05 07:33:25.381947+00', '2026-12-05 07:33:25.381947+00', '{"eTag": "\"8b2c14a2d07af16b499e7693ef67fb66\"", "size": 912889, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.377Z", "contentLength": 912889, "httpStatusCode": 200}', '5a9fc731-b294-4a0f-a075-74bf7ac467a7', NULL, '{}'),
	('86e1ab83-0a88-4a6e-9cdb-76d496cfcb05', 'markets', 'market-images/2/2.jpg', NULL, '2026-12-05 07:33:25.422954+00', '2026-12-05 07:33:25.422954+00', '2026-12-05 07:33:25.422954+00', '{"eTag": "\"b9b10feea9fa2b61fb70435f67cf4047\"", "size": 851334, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.416Z", "contentLength": 851334, "httpStatusCode": 200}', 'be70c8e2-0190-456e-aba4-2b8f137c3565', NULL, '{}'),
	('405c81ed-76d9-496d-8df9-9dc979ce14fa', 'markets', 'market-images/3/3.jpg', NULL, '2026-12-05 07:33:25.451285+00', '2026-12-05 07:33:25.451285+00', '2026-12-05 07:33:25.451285+00', '{"eTag": "\"b6189b65864969f0d30415dd62a446cb\"", "size": 145502, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-05T07:33:25.449Z", "contentLength": 145502, "httpStatusCode": 200}', '0348592a-d74c-4d69-83c6-fe6378e85be7', NULL, '{}');


--
-- Data for Name: s3_multipart_uploads; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: s3_multipart_uploads_parts; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: vector_indexes; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: hooks; Type: TABLE DATA; Schema: supabase_functions; Owner: supabase_functions_admin
--



--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: auth; Owner: supabase_auth_admin
--

SELECT pg_catalog.setval('"auth"."refresh_tokens_id_seq"', 495, true);


--
-- Name: address_types_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."address_types_id_seq"', 6, true);


--
-- Name: addresses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."addresses_id_seq"', 1, true);


--
-- Name: cart_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."cart_items_id_seq"', 1, false);


--
-- Name: carts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."carts_id_seq"', 1, false);


--
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."categories_id_seq"', 9, true);


--
-- Name: country_calling_codes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."country_calling_codes_id_seq"', 1, true);


--
-- Name: markets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."markets_id_seq"', 3, true);


--
-- Name: order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."order_items_id_seq"', 1, false);


--
-- Name: orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."orders_id_seq"', 1, false);


--
-- Name: phone_otps_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."phone_otps_id_seq"', 5, true);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."products_id_seq"', 1, false);


--
-- Name: roles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."roles_id_seq"', 3, true);


--
-- Name: units_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."units_id_seq"', 4, true);


--
-- Name: vendor_applications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."vendor_applications_id_seq"', 1, false);


--
-- Name: vendor_orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."vendor_orders_id_seq"', 1, false);


--
-- Name: vendors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."vendors_id_seq"', 3, false);


--
-- Name: hooks_id_seq; Type: SEQUENCE SET; Schema: supabase_functions; Owner: supabase_functions_admin
--

SELECT pg_catalog.setval('"supabase_functions"."hooks_id_seq"', 1, false);


--
-- PostgreSQL database dump complete
--

-- \unrestrict hdOEmjvNyCOsopY8FGWKfqw2UoscCw6zpWL0NLc6lB3pRkyY2BOFi97aSqQULLP

RESET ALL;
