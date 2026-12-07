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
-- Data for Name: audit_log_entries; Type: TABLE DATA; Schema: auth; Owner: -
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
	('00000000-0000-0000-0000-000000000000', 'e5ce2ef6-f94d-4579-a673-829a6498ab79', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-05 07:57:21.269641+00', ''),
	('00000000-0000-0000-0000-000000000000', '2cd6d7fd-1a01-4729-b462-e55d0e1bc59d', '{"action":"user_confirmation_requested","actor_id":"0a87b27f-8435-4bac-9745-d41da2675ad5","actor_username":"639160000000","actor_via_sso":false,"log_type":"user","traits":{"provider":"phone"}}', '2026-12-06 15:09:45.97122+00', ''),
	('00000000-0000-0000-0000-000000000000', '31e3356d-e72a-4571-916b-cbbc8099d7ba', '{"action":"user_signedup","actor_id":"0a87b27f-8435-4bac-9745-d41da2675ad5","actor_username":"639160000000","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-06 15:09:50.345725+00', ''),
	('00000000-0000-0000-0000-000000000000', '4f8e1656-d372-4a0b-95db-95802d139412', '{"action":"logout","actor_id":"0a87b27f-8435-4bac-9745-d41da2675ad5","actor_username":"639160000000","actor_via_sso":false,"log_type":"account"}', '2026-12-06 15:10:01.104115+00', ''),
	('00000000-0000-0000-0000-000000000000', '81cb7d7f-8f5b-4e1e-b31a-f4413f691852', '{"action":"user_recovery_requested","actor_id":"0a87b27f-8435-4bac-9745-d41da2675ad5","actor_username":"639160000000","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-06 15:11:06.77962+00', ''),
	('00000000-0000-0000-0000-000000000000', '1bd1fc44-9324-4af7-aea1-bb28a227202f', '{"action":"user_signedup","actor_id":"0a87b27f-8435-4bac-9745-d41da2675ad5","actor_username":"639160000000","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-06 15:11:11.878711+00', ''),
	('00000000-0000-0000-0000-000000000000', '02914761-0909-4458-bff1-048f9b80b715', '{"action":"user_recovery_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-06 15:11:45.646871+00', ''),
	('00000000-0000-0000-0000-000000000000', '90bc9a01-108c-422d-9543-141db3a62476', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-06 15:11:49.052074+00', ''),
	('00000000-0000-0000-0000-000000000000', '4f2199f2-d80c-454e-b1f9-5b01f84892f4', '{"action":"logout","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"account"}', '2026-12-06 15:16:51.393811+00', ''),
	('00000000-0000-0000-0000-000000000000', 'bc2f6ad3-4872-45c1-895a-f69f1a328cd1', '{"action":"user_recovery_requested","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-06 15:18:21.143644+00', ''),
	('00000000-0000-0000-0000-000000000000', '1a55c2b5-9808-409f-a337-b26f04033ae4', '{"action":"user_signedup","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-06 15:18:24.596159+00', ''),
	('00000000-0000-0000-0000-000000000000', '020abf87-43d4-49e5-8dbd-45985e170846', '{"action":"logout","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"account"}', '2026-12-06 15:22:19.093343+00', ''),
	('00000000-0000-0000-0000-000000000000', '32561cac-ba68-40c4-98ef-657772999fa2', '{"action":"user_recovery_requested","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-06 15:22:42.373408+00', ''),
	('00000000-0000-0000-0000-000000000000', '2d466d57-8b5f-4a5a-a407-2805b547541e', '{"action":"user_signedup","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-06 15:22:47.092492+00', ''),
	('00000000-0000-0000-0000-000000000000', '9b9609b6-4390-480a-9f93-a1cb22321f5a', '{"action":"logout","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"account"}', '2026-12-06 15:25:44.881883+00', ''),
	('00000000-0000-0000-0000-000000000000', '2458b50a-7c79-43ec-942b-9050a209ca2b', '{"action":"login","actor_id":"c0d2e703-44bf-4ed0-ba0d-9581f809bb4d","actor_username":"63994749680","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:11:15.592294+00', ''),
	('00000000-0000-0000-0000-000000000000', 'cb6bafd4-45e9-4678-b0d6-ce14d1d7f219', '{"action":"user_recovery_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-06 15:25:55.361903+00', ''),
	('00000000-0000-0000-0000-000000000000', 'a75b00d0-9305-48cd-89c7-388bd605eea2', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-06 15:25:58.47969+00', ''),
	('00000000-0000-0000-0000-000000000000', '2e91d72e-0c81-428a-bac1-271bd1b98f08', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"25923f5b-4614-42ec-9ab3-751324217038","user_phone":"639171234567"}}', '2026-12-06 16:03:29.464069+00', ''),
	('00000000-0000-0000-0000-000000000000', 'ef7f9dc6-fefd-4c92-950c-d9581f73c15c', '{"action":"user_recovery_requested","actor_id":"25923f5b-4614-42ec-9ab3-751324217038","actor_username":"639171234567","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-06 16:04:25.152749+00', ''),
	('00000000-0000-0000-0000-000000000000', '2c8fabef-59cf-4dbb-ba6c-13b845f89217', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"e51f94f6-498b-48f8-a21c-d6253134b19f","user_phone":"63990977040"}}', '2026-12-06 16:04:58.83806+00', ''),
	('00000000-0000-0000-0000-000000000000', '1a689f7c-01d5-4d83-8839-7d154849aa5d', '{"action":"login","actor_id":"e51f94f6-498b-48f8-a21c-d6253134b19f","actor_username":"63990977040","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:05:01.001509+00', ''),
	('00000000-0000-0000-0000-000000000000', '5f85e0cb-771a-4455-978d-91000a5abe86', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"e51f94f6-498b-48f8-a21c-d6253134b19f","user_phone":"63990977040"}}', '2026-12-06 16:05:18.331362+00', ''),
	('00000000-0000-0000-0000-000000000000', '0e76ecc0-845e-4ef4-b8ed-4ad1021b7808', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"b17b5316-4edd-4b1c-8f39-7e9bf382fd2d","user_phone":"63991194630"}}', '2026-12-06 16:05:22.347625+00', ''),
	('00000000-0000-0000-0000-000000000000', 'fe9bbbbb-08d0-4d75-9f8a-408c40b02aab', '{"action":"login","actor_id":"b17b5316-4edd-4b1c-8f39-7e9bf382fd2d","actor_username":"63991194630","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:05:22.641586+00', ''),
	('00000000-0000-0000-0000-000000000000', 'a75c9dd3-a10c-4da6-b3f9-9f8b3c7b6b69', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"82d9584c-299d-4663-8ba5-89c8e65ede50","user_phone":"63991227341"}}', '2026-12-06 16:05:22.835521+00', ''),
	('00000000-0000-0000-0000-000000000000', 'b7abb011-c418-4b2f-8cfa-211af62a6a21', '{"action":"login","actor_id":"82d9584c-299d-4663-8ba5-89c8e65ede50","actor_username":"63991227341","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:05:23.056302+00', ''),
	('00000000-0000-0000-0000-000000000000', 'b67c99f7-7f97-4c35-bf69-51343dd04c7f', '{"action":"user_signedup","actor_id":"25923f5b-4614-42ec-9ab3-751324217038","actor_username":"639171234567","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-06 16:05:26.427847+00', ''),
	('00000000-0000-0000-0000-000000000000', 'bd19474f-d0a6-4a8e-8746-a8d603b45c88', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"b17b5316-4edd-4b1c-8f39-7e9bf382fd2d","user_phone":"63991194630"}}', '2026-12-06 16:06:26.585592+00', ''),
	('00000000-0000-0000-0000-000000000000', '3600cc93-c59d-4df7-a8dc-40b464146e9e', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"82d9584c-299d-4663-8ba5-89c8e65ede50","user_phone":"63991227341"}}', '2026-12-06 16:06:26.627898+00', ''),
	('00000000-0000-0000-0000-000000000000', '6512f39a-33a0-4da5-886f-c2e4a1cba8f0', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"0ccd0c67-2ce7-4e1c-89a0-325e54bc1fdc","user_phone":"63992300550"}}', '2026-12-06 16:07:14.898628+00', ''),
	('00000000-0000-0000-0000-000000000000', 'cc2adc04-0827-4ae7-9a5f-a3cc133cdf31', '{"action":"login","actor_id":"0ccd0c67-2ce7-4e1c-89a0-325e54bc1fdc","actor_username":"63992300550","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:07:15.736688+00', ''),
	('00000000-0000-0000-0000-000000000000', '88393e82-0059-4cef-9446-97084f956efb', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"f45a50c3-9190-49a8-af5e-81468b99e24d","user_phone":"63992359471"}}', '2026-12-06 16:07:16.224428+00', ''),
	('00000000-0000-0000-0000-000000000000', 'f07faa01-4997-442a-a3f9-fa135e737d21', '{"action":"login","actor_id":"f45a50c3-9190-49a8-af5e-81468b99e24d","actor_username":"63992359471","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:07:16.920776+00', ''),
	('00000000-0000-0000-0000-000000000000', '0091a907-5768-4df4-977b-cceffc481494', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"0ccd0c67-2ce7-4e1c-89a0-325e54bc1fdc","user_phone":"63992300550"}}', '2026-12-06 16:07:18.443198+00', ''),
	('00000000-0000-0000-0000-000000000000', 'ba5af9fe-bad2-4b89-90eb-28312c37e75f', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"f45a50c3-9190-49a8-af5e-81468b99e24d","user_phone":"63992359471"}}', '2026-12-06 16:07:19.101345+00', ''),
	('00000000-0000-0000-0000-000000000000', '46f5e995-512d-46aa-ade9-392a69432389', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"a9acd25c-f29b-49d3-b7ef-0e034838e5b3","user_phone":"63992768730"}}', '2026-12-06 16:07:57.735801+00', ''),
	('00000000-0000-0000-0000-000000000000', '63e055da-5a28-49a9-8ade-70cc2c44a66c', '{"action":"login","actor_id":"a9acd25c-f29b-49d3-b7ef-0e034838e5b3","actor_username":"63992768730","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:08:00.31879+00', ''),
	('00000000-0000-0000-0000-000000000000', 'fbbcc76d-3035-4689-a505-fb861e1daac3', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"a22bb549-702c-4d98-ad58-06fddc60772f","user_phone":"63992814881"}}', '2026-12-06 16:08:02.24381+00', ''),
	('00000000-0000-0000-0000-000000000000', '31d14d5f-9d64-4dd6-a243-31a7ed3f4618', '{"action":"login","actor_id":"a22bb549-702c-4d98-ad58-06fddc60772f","actor_username":"63992814881","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:08:02.70627+00', ''),
	('00000000-0000-0000-0000-000000000000', '8176f335-4d3e-450a-ac15-95fec3cfe97d', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"a22bb549-702c-4d98-ad58-06fddc60772f","user_phone":"63992814881"}}', '2026-12-06 16:11:14.972807+00', ''),
	('00000000-0000-0000-0000-000000000000', 'e866623b-791b-4534-94a4-dd73a3a145fd', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"c0d2e703-44bf-4ed0-ba0d-9581f809bb4d","user_phone":"63994749680"}}', '2026-12-06 16:11:15.251974+00', ''),
	('00000000-0000-0000-0000-000000000000', 'c0d37b90-67c9-43f5-9940-f6382cb4749e', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"b70aa29f-6549-4fe6-ad76-a67183fcbaa2","user_phone":"63994756821"}}', '2026-12-06 16:11:15.879737+00', ''),
	('00000000-0000-0000-0000-000000000000', 'f27a6234-df79-46b9-a2a4-d59e2abdeff2', '{"action":"login","actor_id":"b70aa29f-6549-4fe6-ad76-a67183fcbaa2","actor_username":"63994756821","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:11:16.485177+00', ''),
	('00000000-0000-0000-0000-000000000000', '40a96cca-939f-4a95-a458-971ec49eb1f8', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"a9acd25c-f29b-49d3-b7ef-0e034838e5b3","user_phone":"63992768730"}}', '2026-12-06 16:12:30.423108+00', ''),
	('00000000-0000-0000-0000-000000000000', '24167b9d-9d58-4919-8886-10623c2bbf77', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"c0d2e703-44bf-4ed0-ba0d-9581f809bb4d","user_phone":"63994749680"}}', '2026-12-06 16:12:30.507167+00', ''),
	('00000000-0000-0000-0000-000000000000', '41f34620-77fa-470b-92b0-5f8346bd8988', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"b70aa29f-6549-4fe6-ad76-a67183fcbaa2","user_phone":"63994756821"}}', '2026-12-06 16:12:30.577455+00', ''),
	('00000000-0000-0000-0000-000000000000', '45d41aa2-c7dc-4eb2-bd29-8f4ee34a2480', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"4cb578bd-91fd-4041-8786-d46c2cf54e53","user_phone":"63995505730"}}', '2026-12-06 16:12:30.707515+00', ''),
	('00000000-0000-0000-0000-000000000000', '4d6f8bed-b0be-4a95-b92a-9b22933bd517', '{"action":"login","actor_id":"4cb578bd-91fd-4041-8786-d46c2cf54e53","actor_username":"63995505730","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:12:30.868746+00', ''),
	('00000000-0000-0000-0000-000000000000', '40b0e37c-78d2-4309-949f-6f8feab8f4fe', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone","user_email":"","user_id":"f95f3a99-4cc0-4926-a46f-fc61b89aaebc","user_phone":"63995508931"}}', '2026-12-06 16:12:31.033348+00', ''),
	('00000000-0000-0000-0000-000000000000', 'efa02f6c-fb3e-4c6c-94e3-e23c79c8dce1', '{"action":"login","actor_id":"f95f3a99-4cc0-4926-a46f-fc61b89aaebc","actor_username":"63995508931","actor_via_sso":false,"log_type":"account","traits":{"provider":"phone"}}', '2026-12-06 16:12:31.179896+00', ''),
	('00000000-0000-0000-0000-000000000000', 'c7e6c90d-6798-4830-a642-2cfeb9b19485', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"4cb578bd-91fd-4041-8786-d46c2cf54e53","user_phone":"63995505730"}}', '2026-12-06 16:12:32.358159+00', ''),
	('00000000-0000-0000-0000-000000000000', 'e17a68aa-4c51-4533-b9b2-b78fc27b2d9b', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"f95f3a99-4cc0-4926-a46f-fc61b89aaebc","user_phone":"63995508931"}}', '2026-12-06 16:12:32.401262+00', ''),
	('00000000-0000-0000-0000-000000000000', 'f6a36631-420c-4c1d-b641-3aa3b4a8be34', '{"action":"user_recovery_requested","actor_id":"25923f5b-4614-42ec-9ab3-751324217038","actor_username":"639171234567","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-06 16:15:29.548689+00', ''),
	('00000000-0000-0000-0000-000000000000', 'dbf0b5b3-70e8-4897-ab1c-af6da1ccf67b', '{"action":"user_signedup","actor_id":"25923f5b-4614-42ec-9ab3-751324217038","actor_username":"639171234567","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-06 16:16:14.142813+00', ''),
	('00000000-0000-0000-0000-000000000000', '51672d41-5151-41af-82ed-c9695506cb12', '{"action":"logout","actor_id":"25923f5b-4614-42ec-9ab3-751324217038","actor_username":"639171234567","actor_via_sso":false,"log_type":"account"}', '2026-12-06 16:22:07.885297+00', ''),
	('00000000-0000-0000-0000-000000000000', '5e4c648c-e985-4756-ae2a-294a560e3507', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"","user_id":"25923f5b-4614-42ec-9ab3-751324217038","user_phone":"639171234567"}}', '2026-12-06 16:22:58.526854+00', ''),
	('00000000-0000-0000-0000-000000000000', '969cfe2d-79e4-4255-b5cd-4a0bcbff31bc', '{"action":"token_refreshed","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"token"}', '2026-12-06 16:28:16.828122+00', ''),
	('00000000-0000-0000-0000-000000000000', '4151cb04-7e03-4337-9d08-14dc93d27f12', '{"action":"token_revoked","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"token"}', '2026-12-06 16:28:16.829287+00', ''),
	('00000000-0000-0000-0000-000000000000', '12e8bfbd-299e-4db8-86e8-14a75e2a951d', '{"action":"logout","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"account"}', '2026-12-06 16:36:24.769434+00', ''),
	('00000000-0000-0000-0000-000000000000', '2cc92ab3-fc46-4d62-8736-5e454eafd272', '{"action":"user_recovery_requested","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-06 16:36:30.765003+00', ''),
	('00000000-0000-0000-0000-000000000000', 'e20587ba-ba7d-4573-bc86-3ac3febcb855', '{"action":"user_signedup","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-06 16:36:33.586285+00', ''),
	('00000000-0000-0000-0000-000000000000', '072fca33-bd61-41de-884e-9d03acf0b714', '{"action":"logout","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"account"}', '2026-12-06 16:44:22.779817+00', ''),
	('00000000-0000-0000-0000-000000000000', 'db26d88b-b2cf-451e-a97f-dac7a128960a', '{"action":"user_recovery_requested","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-06 16:44:32.077257+00', ''),
	('00000000-0000-0000-0000-000000000000', '41e212be-aad8-48fb-a3ab-d97bd8081363', '{"action":"user_signedup","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-06 16:44:34.852794+00', ''),
	('00000000-0000-0000-0000-000000000000', 'f28c5d6c-a2ae-4b50-aa8f-52b42b65af22', '{"action":"token_refreshed","actor_id":"0a87b27f-8435-4bac-9745-d41da2675ad5","actor_username":"639160000000","actor_via_sso":false,"log_type":"token"}', '2026-12-06 16:57:10.935767+00', ''),
	('00000000-0000-0000-0000-000000000000', '5fe9196d-2463-4f9a-a2d6-415f5086fb67', '{"action":"token_revoked","actor_id":"0a87b27f-8435-4bac-9745-d41da2675ad5","actor_username":"639160000000","actor_via_sso":false,"log_type":"token"}', '2026-12-06 16:57:10.937513+00', '');


--
-- Data for Name: custom_oauth_providers; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: flow_state; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: -
--

INSERT INTO "auth"."users" ("instance_id", "id", "aud", "role", "email", "encrypted_password", "email_confirmed_at", "invited_at", "confirmation_token", "confirmation_sent_at", "recovery_token", "recovery_sent_at", "email_change_token_new", "email_change", "email_change_sent_at", "last_sign_in_at", "raw_app_meta_data", "raw_user_meta_data", "is_super_admin", "created_at", "updated_at", "phone", "phone_confirmed_at", "phone_change", "phone_change_token", "phone_change_sent_at", "email_change_token_current", "email_change_confirm_status", "banned_until", "reauthentication_token", "reauthentication_sent_at", "is_sso_user", "deleted_at", "is_anonymous") VALUES
	('00000000-0000-0000-0000-000000000000', '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'authenticated', 'authenticated', NULL, '$2a$10$MQ00.Mf3SRGlnvMvSDWt8uLLG74EpHR4rLV0CtQA7IkzKSl99SKny', NULL, NULL, '', '2026-12-05 07:50:58.157871+00', '', NULL, '', '', NULL, '2026-12-05 07:51:02.138871+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "76dbbdd6-cae3-446e-8755-d96a7df4a507", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:50:58.150478+00', '2026-12-05 07:51:02.141163+00', '639210000005', '2026-12-05 07:51:02.135884+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'authenticated', 'authenticated', NULL, '$2a$10$fKwsFKLwCvvaF8fANbfte.iHyAMxO.DTcYtX1TqlYw6NPdjXQCmPG', NULL, NULL, '', '2026-12-05 07:49:55.777629+00', '', NULL, '', '', NULL, '2026-12-05 07:49:59.862497+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "ac5303f8-82f4-45bb-91cf-9ecfaa950ffc", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:49:55.768646+00', '2026-12-05 07:49:59.865907+00', '639200000004', '2026-12-05 07:49:59.857913+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '70089765-9427-42a1-9375-af773c4c7594', 'authenticated', 'authenticated', NULL, '$2a$10$.cImRQjhmblKy.1H/AzFNeHvdZs854Lr9Mx3nbVQqzGz4eGjwo1g.', NULL, NULL, '', '2026-12-06 16:44:32.078257+00', '', NULL, '', '', NULL, '2026-12-06 16:44:34.859908+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "70089765-9427-42a1-9375-af773c4c7594", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:37:16.209762+00', '2026-12-06 16:44:34.863243+00', '639190000003', '2026-12-06 16:44:34.854441+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '0a87b27f-8435-4bac-9745-d41da2675ad5', 'authenticated', 'authenticated', NULL, '$2a$10$Usq1YAOFcCCf7lyx2qptou.8C3mEhOwheODEZaZzoxkYRRKGT2tOW', NULL, NULL, '', '2026-12-06 15:11:06.780935+00', '', NULL, '', '', NULL, '2026-12-06 15:11:11.884086+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "0a87b27f-8435-4bac-9745-d41da2675ad5", "email_verified": false, "phone_verified": false}', NULL, '2026-12-06 15:09:45.963396+00', '2026-12-06 16:57:10.940263+00', '639160000000', '2026-12-06 15:11:11.879673+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'authenticated', 'authenticated', NULL, '$2a$10$JBXuOIMQ3ttQWwGhoUjRLeaSH2cs6KbmlhajJ2LBQR1yIiiyq2Cga', NULL, NULL, '', '2026-12-06 15:25:55.36318+00', '', NULL, '', '', NULL, '2026-12-06 15:25:58.483495+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "e4beb2b3-d335-4f02-bd4b-76fcf3e6539c", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:35:13.64232+00', '2026-12-06 16:28:16.833133+00', '639170000001', '2026-12-06 15:25:58.480638+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '910c080c-64de-42dd-a109-69eb70b72b3b', 'authenticated', 'authenticated', NULL, '$2a$10$HfTmMM7D9/qC2bkjUsSm2e0dBc2I7inMjnUW9SItY269ZDpN5MFM2', NULL, NULL, '', '2026-12-06 16:36:30.766144+00', '', NULL, '', '', NULL, '2026-12-06 16:36:33.590723+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "910c080c-64de-42dd-a109-69eb70b72b3b", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:35:57.628638+00', '2026-12-06 16:36:33.597361+00', '639180000002', '2026-12-06 16:36:33.58717+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false);


--
-- Data for Name: identities; Type: TABLE DATA; Schema: auth; Owner: -
--

INSERT INTO "auth"."identities" ("provider_id", "user_id", "identity_data", "provider", "last_sign_in_at", "created_at", "updated_at", "id") VALUES
	('e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', '{"sub": "e4beb2b3-d335-4f02-bd4b-76fcf3e6539c", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:35:13.64747+00', '2026-12-05 07:35:13.647516+00', '2026-12-05 07:35:13.647516+00', '7617959a-04c5-432d-bd08-fb18153ed5c9'),
	('910c080c-64de-42dd-a109-69eb70b72b3b', '910c080c-64de-42dd-a109-69eb70b72b3b', '{"sub": "910c080c-64de-42dd-a109-69eb70b72b3b", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:35:57.631966+00', '2026-12-05 07:35:57.631992+00', '2026-12-05 07:35:57.631992+00', '130de61c-68bd-45f2-82ad-50cfd5970e98'),
	('70089765-9427-42a1-9375-af773c4c7594', '70089765-9427-42a1-9375-af773c4c7594', '{"sub": "70089765-9427-42a1-9375-af773c4c7594", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:37:16.213283+00', '2026-12-05 07:37:16.21331+00', '2026-12-05 07:37:16.21331+00', '0548d8d4-889e-41a9-8b76-3936454bcdd6'),
	('ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', '{"sub": "ac5303f8-82f4-45bb-91cf-9ecfaa950ffc", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:49:55.772662+00', '2026-12-05 07:49:55.77272+00', '2026-12-05 07:49:55.77272+00', '06ef7290-a5fd-47b8-9b3e-4a133f013a70'),
	('76dbbdd6-cae3-446e-8755-d96a7df4a507', '76dbbdd6-cae3-446e-8755-d96a7df4a507', '{"sub": "76dbbdd6-cae3-446e-8755-d96a7df4a507", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-05 07:50:58.154614+00', '2026-12-05 07:50:58.154657+00', '2026-12-05 07:50:58.154657+00', '42ee9fb8-04d2-4e4e-b76f-90a48f392242'),
	('0a87b27f-8435-4bac-9745-d41da2675ad5', '0a87b27f-8435-4bac-9745-d41da2675ad5', '{"sub": "0a87b27f-8435-4bac-9745-d41da2675ad5", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-06 15:09:45.968501+00', '2026-12-06 15:09:45.968531+00', '2026-12-06 15:09:45.968531+00', 'f3fc00a2-fbdd-4c33-815d-8eb71f676b6d');


--
-- Data for Name: instances; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: oauth_clients; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: sessions; Type: TABLE DATA; Schema: auth; Owner: -
--

INSERT INTO "auth"."sessions" ("id", "user_id", "created_at", "updated_at", "factor_id", "aal", "not_after", "refreshed_at", "user_agent", "ip", "tag", "oauth_client_id", "refresh_token_hmac_key", "refresh_token_counter", "scopes") VALUES
	('2983b71e-606c-4f9c-8ddb-30ecc047ce64', '70089765-9427-42a1-9375-af773c4c7594', '2026-12-06 16:44:34.860021+00', '2026-12-06 16:44:34.860021+00', NULL, 'aal1', NULL, NULL, 'Expo/1017898 CFNetwork/3860.300.31 Darwin/25.2.0', '172.18.0.1', NULL, NULL, NULL, NULL, NULL),
	('0a2f9e0a-de6a-4829-80f4-b0b422137e1e', '0a87b27f-8435-4bac-9745-d41da2675ad5', '2026-12-06 15:11:11.884291+00', '2026-12-06 16:57:10.942072+00', NULL, 'aal1', NULL, '2026-12-06 16:57:10.941975', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '172.18.0.1', NULL, NULL, NULL, NULL, NULL);


--
-- Data for Name: mfa_amr_claims; Type: TABLE DATA; Schema: auth; Owner: -
--

INSERT INTO "auth"."mfa_amr_claims" ("session_id", "created_at", "updated_at", "authentication_method", "id") VALUES
	('0a2f9e0a-de6a-4829-80f4-b0b422137e1e', '2026-12-06 15:11:11.887835+00', '2026-12-06 15:11:11.887835+00', 'otp', 'e9f6052b-478c-4ab9-9f2d-72556f82a639'),
	('2983b71e-606c-4f9c-8ddb-30ecc047ce64', '2026-12-06 16:44:34.863726+00', '2026-12-06 16:44:34.863726+00', 'otp', 'e8075a8a-d382-4334-962c-3eb1fddf39f7');


--
-- Data for Name: mfa_factors; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: mfa_challenges; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: oauth_authorizations; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: oauth_client_states; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: oauth_consents; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: one_time_tokens; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: auth; Owner: -
--

INSERT INTO "auth"."refresh_tokens" ("instance_id", "id", "token", "user_id", "revoked", "created_at", "updated_at", "parent", "session_id") VALUES
	('00000000-0000-0000-0000-000000000000', 517, 'b3g5xh2ila33', '70089765-9427-42a1-9375-af773c4c7594', false, '2026-12-06 16:44:34.861487+00', '2026-12-06 16:44:34.861487+00', NULL, '2983b71e-606c-4f9c-8ddb-30ecc047ce64'),
	('00000000-0000-0000-0000-000000000000', 497, 'hgaaxlqzslm2', '0a87b27f-8435-4bac-9745-d41da2675ad5', true, '2026-12-06 15:11:11.885577+00', '2026-12-06 16:57:10.938323+00', NULL, '0a2f9e0a-de6a-4829-80f4-b0b422137e1e'),
	('00000000-0000-0000-0000-000000000000', 518, 'theyiwjwmzlf', '0a87b27f-8435-4bac-9745-d41da2675ad5', false, '2026-12-06 16:57:10.939172+00', '2026-12-06 16:57:10.939172+00', 'hgaaxlqzslm2', '0a2f9e0a-de6a-4829-80f4-b0b422137e1e');


--
-- Data for Name: sso_providers; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: saml_providers; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: saml_relay_states; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: sso_domains; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: webauthn_challenges; Type: TABLE DATA; Schema: auth; Owner: -
--



--
-- Data for Name: webauthn_credentials; Type: TABLE DATA; Schema: auth; Owner: -
--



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
	('active', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'John', 'Mendoza', NULL, NULL, '+639200000004', NULL, NULL),
	('active', '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'Mark', 'Garcia', NULL, NULL, '+639210000005', NULL, NULL),
	('active', '0a87b27f-8435-4bac-9745-d41da2675ad5', 'Admin', 'Admin', NULL, NULL, '+639160000000', NULL, NULL),
	('active', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'Mariel', 'Villanueva', NULL, NULL, '+639170000001', NULL, '1987-05-14'),
	('active', '910c080c-64de-42dd-a109-69eb70b72b3b', 'Jomar', 'Bautista', NULL, NULL, '+639180000002', NULL, '1984-08-23'),
	('active', '70089765-9427-42a1-9375-af773c4c7594', 'Rica', 'Manalo', NULL, NULL, '+639190000003', NULL, '1981-11-09');


--
-- Data for Name: addresses; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: carts; Type: TABLE DATA; Schema: public; Owner: -
--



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

INSERT INTO "public"."markets" ("id", "name", "coordinates", "status", "created_at", "updated_at", "image_path") VALUES
	(1, 'Legazpi City', '{"latitude": 13.14681, "longitude": 123.75033}', 'open', '2026-03-17 15:00:13', '2026-03-17 15:00:17', 'market-images/1/1.jpg'),
	(2, 'New Albay', '{"latitude":13.139,"longitude":123.743}', 'open', '2026-03-17 15:03:53', '2026-03-17 15:03:54', 'market-images/2/2.jpg'),
	(3, 'Daraga', '{"latitude": 13.1502, "longitude": 123.7142}', 'open', '2026-03-17 15:09:09', '2026-03-17 15:09:12', 'market-images/3/3.jpg');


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

INSERT INTO "public"."products" ("id", "vendor_id", "name", "category", "price", "unit", "created_at", "image_path", "stock", "status") VALUES
	(5, 3, 'Eggplant (Talong)', 9, 80, 2, '2026-12-06 16:29:45.271473+00', 'product-images/vendor-3/01c1acfd-ac67-4c0d-ab08-fe402ffd244b.jpg', 25, 'active'),
	(6, 3, 'Tomato', 9, 100, 2, '2026-12-06 16:31:29.549987+00', 'product-images/vendor-3/74e852ff-b31e-42f0-8afd-c0696b049c0f.jpg', 30, 'active'),
	(7, 3, 'Native Pechay', 9, 80, 2, '2026-12-06 16:32:47.085582+00', 'product-images/vendor-3/c6464a50-bd59-478d-8e70-142249f23b03.jpg', 15, 'active'),
	(8, 3, 'Saba Banana', 2, 45, 2, '2026-12-06 16:34:15.645656+00', 'product-images/vendor-3/5e47c0d9-9b63-422f-b8bd-80805329d122.jpg', 35, 'active'),
	(9, 3, 'Calamansi', 2, 80, 2, '2026-12-06 16:34:57.163143+00', 'product-images/vendor-3/b89f089c-2936-488d-afff-9dd56b83f28c.jpg', 20, 'active'),
	(10, 3, 'Ripe Papaya', 2, 60, 2, '2026-12-06 16:35:46.92692+00', 'product-images/vendor-3/a716ad68-9b7a-4e7f-8a20-9faeb46eb203.jpg', 25, 'active'),
	(11, 4, 'Pork Belly (Liempo)', 3, 260, 2, '2026-12-06 16:37:56.823164+00', 'product-images/vendor-4/40521ab6-27f6-491a-9ea1-acd04e6b7009.jpg', 30, 'active'),
	(12, 4, 'Pork Shoulder (Kasim)', 3, 250, 2, '2026-12-06 16:38:49.519209+00', 'product-images/vendor-4/46347938-1796-4d84-bf3e-bab9c6df0f10.jpg', 25, 'active'),
	(13, 4, 'Whole Dressed Chicken', 5, 200, 2, '2026-12-06 16:39:40.065583+00', 'product-images/vendor-4/b3a3dacc-dde5-4b75-9e0f-4734211cf61c.jpg', 35, 'active'),
	(14, 4, 'Chicken Drumsticks', 5, 220, 2, '2026-12-06 16:40:23.367075+00', 'product-images/vendor-4/3986a440-5997-4fd4-86c7-c87e7f7c8142.jpg', 20, 'active'),
	(15, 4, 'Milkfish (Bangus)', 7, 200, 2, '2026-12-06 16:41:16.417334+00', 'product-images/vendor-4/7cab309e-b1f9-4121-9bc4-9c8be54f00c8.jpg', 25, 'active'),
	(16, 4, 'Round Scad (Galunggong)', 7, 240, 2, '2026-12-06 16:42:13.5743+00', 'product-images/vendor-4/22052362-e3eb-45af-b9eb-bece4d1e8479.jpg', 20, 'active'),
	(17, 5, 'Well-Milled Rice', 6, 52, 2, '2026-12-06 16:45:49.47925+00', 'product-images/vendor-5/cdb167bd-691f-4fe3-bd1a-8ce54bdd30e1.jpg', 100, 'active'),
	(18, 5, 'Premium Rice', 6, 58, 2, '2026-12-06 16:46:32.953552+00', 'product-images/vendor-5/7c90e00e-5060-4391-a4a4-b89ffe4b5330.jpg', 80, 'active'),
	(19, 5, 'Medium White Eggs', 1, 8, 3, '2026-12-06 16:47:37.565596+00', 'product-images/vendor-5/0d7b86de-7563-4fba-b82e-c719ac940fd2.jpg', 180, 'active'),
	(20, 5, 'Large White Eggs', 1, 9, 3, '2026-12-06 16:48:22.949701+00', 'product-images/vendor-5/06f2a611-c0d2-4f43-b937-1b54c92059e0.jpg', 150, 'active'),
	(21, 5, 'Red Onion (Sibuyas)', 8, 140, 2, '2026-12-06 16:49:18.136189+00', 'product-images/vendor-5/71233b9d-b524-4103-ac35-7751d6ed38d0.jpg', 20, 'active'),
	(22, 5, 'Garlic (Bawang)', 8, 140, 2, '2026-12-06 16:50:05.663617+00', 'product-images/vendor-5/551e94df-8e6f-48b8-94c1-abdc273cd2cc.jpg', 25, 'active');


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



--
-- Data for Name: vendor_orders; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: phone_otps; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."roles" ("id", "name") VALUES
	(1, 'consumer'),
	(2, 'vendor'),
	(3, 'admin');


--
-- Data for Name: user_roles; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."user_roles" ("user_id", "role_id") VALUES
	('0a87b27f-8435-4bac-9745-d41da2675ad5', 3);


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
-- Data for Name: buckets_analytics; Type: TABLE DATA; Schema: storage; Owner: -
--



--
-- Data for Name: buckets_vectors; Type: TABLE DATA; Schema: storage; Owner: -
--



--
-- Data for Name: iceberg_namespaces; Type: TABLE DATA; Schema: storage; Owner: -
--



--
-- Data for Name: iceberg_tables; Type: TABLE DATA; Schema: storage; Owner: -
--



--
-- Data for Name: objects; Type: TABLE DATA; Schema: storage; Owner: -
--

INSERT INTO "storage"."objects" ("id", "bucket_id", "name", "owner", "created_at", "updated_at", "last_accessed_at", "metadata", "version", "owner_id", "user_metadata") VALUES
	('405c81ed-76d9-496d-8df9-9dc979ce14fa', 'markets', 'market-images/3/3.jpg', NULL, '2026-12-05 07:33:25.451285+00', '2026-12-06 15:08:23.80762+00', '2026-12-05 07:33:25.451285+00', '{"eTag": "\"b6189b65864969f0d30415dd62a446cb\"", "size": 145502, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.803Z", "contentLength": 145502, "httpStatusCode": 200}', '68d07c3d-b07c-40c2-aab8-e07096955b97', NULL, '{}'),
	('841c3a8d-cd8b-4482-bf93-66bbfe468e33', 'categories', 'category-images/3/3.png', NULL, '2026-12-05 07:33:25.194874+00', '2026-12-06 15:08:23.404581+00', '2026-12-05 07:33:25.194874+00', '{"eTag": "\"394f08a4aa5546328ec1a5406a44247f\"", "size": 251107, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.402Z", "contentLength": 251107, "httpStatusCode": 200}', '3880d5d1-c637-4951-b4a1-ab377c2da8a1', NULL, '{}'),
	('cf1696ed-ee89-4849-85f7-b3b18604c88a', 'categories', 'category-images/1/1.png', NULL, '2026-12-05 07:33:25.126569+00', '2026-12-06 15:08:23.320528+00', '2026-12-05 07:33:25.126569+00', '{"eTag": "\"53f96aa88ddfb2e328bbae5f77a53135\"", "size": 217778, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.317Z", "contentLength": 217778, "httpStatusCode": 200}', '4ea9333e-60b8-418d-b149-bd7ff5dcd354', NULL, '{}'),
	('0bb2fe60-fe8a-4913-a706-6166e7acb824', 'categories', 'category-images/7/7.png', NULL, '2026-12-05 07:33:25.275405+00', '2026-12-06 15:08:23.509965+00', '2026-12-05 07:33:25.275405+00', '{"eTag": "\"546a5e9ac452dda99939f0b7e913b940\"", "size": 254139, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.506Z", "contentLength": 254139, "httpStatusCode": 200}', 'cf9c567c-628b-4092-a271-41b9b69c4924', NULL, '{}'),
	('ad002634-6926-4717-a4c0-d5c0d32046ef', 'categories', 'category-images/2/2.png', NULL, '2026-12-05 07:33:25.167759+00', '2026-12-06 15:08:23.369122+00', '2026-12-05 07:33:25.167759+00', '{"eTag": "\"116f09a5c936d1288bc7fbf7b06da536\"", "size": 184881, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.366Z", "contentLength": 184881, "httpStatusCode": 200}', 'c10b85f4-8393-41e7-9b7c-d04015d13a0d', NULL, '{}'),
	('84648d54-1f4f-4f29-82be-fbc3e8f46595', 'categories', 'category-images/5/5.png', NULL, '2026-12-05 07:33:25.21891+00', '2026-12-06 15:08:23.436271+00', '2026-12-05 07:33:25.21891+00', '{"eTag": "\"a9c8d6af987cab805764dcec5d4dc97c\"", "size": 197438, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.433Z", "contentLength": 197438, "httpStatusCode": 200}', '67f1bed6-7c0a-4f5e-9e98-1d7744f65d07', NULL, '{}'),
	('c632bef8-1a66-41e1-b2f1-50a7e608258d', 'country-flags', 'PH.png', NULL, '2026-12-05 07:33:01.393877+00', '2026-12-06 15:08:23.601528+00', '2026-12-05 07:33:01.393877+00', '{"eTag": "\"94abb7cb3557f8911b0b01a2df8401d5\"", "size": 465, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.600Z", "contentLength": 465, "httpStatusCode": 200}', 'ff43d60a-ba87-4fc4-b5ec-34d18fbe7953', NULL, '{}'),
	('d7322831-ae4d-477f-89e7-5e143ed86311', 'categories', 'category-images/6/6.png', NULL, '2026-12-05 07:33:25.24916+00', '2026-12-06 15:08:23.46859+00', '2026-12-05 07:33:25.24916+00', '{"eTag": "\"a6ef9f0263bbd5add42b224a8870764d\"", "size": 325441, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.466Z", "contentLength": 325441, "httpStatusCode": 200}', '8c37eb56-f982-441c-8843-54f6575a6090', NULL, '{}'),
	('bb4fd87d-28c5-463d-b47e-66c1fbb7445a', 'categories', 'category-images/8/8.png', NULL, '2026-12-05 07:33:25.299364+00', '2026-12-06 15:08:23.550642+00', '2026-12-05 07:33:25.299364+00', '{"eTag": "\"aff90d72c5ca4f760431f1da532c6ef6\"", "size": 291569, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.547Z", "contentLength": 291569, "httpStatusCode": 200}', '3343820f-e571-4640-ae36-4009ba0231a2', NULL, '{}'),
	('f1633cf9-33b2-4fff-a308-4587f5d8350c', 'categories', 'category-images/9/9.png', NULL, '2026-12-05 07:33:25.326199+00', '2026-12-06 15:08:23.580894+00', '2026-12-05 07:33:25.326199+00', '{"eTag": "\"716694f803e636adb06188b6998b92cb\"", "size": 227330, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.578Z", "contentLength": 227330, "httpStatusCode": 200}', '1eb2a8ca-6230-4ea2-85c4-038940af4bee', NULL, '{}'),
	('4a3c623e-f5e1-48d4-bfa5-17670efee37d', 'markets', 'market-images/1/1.jpg', NULL, '2026-12-05 07:33:25.381947+00', '2026-12-06 15:08:23.635713+00', '2026-12-05 07:33:25.381947+00', '{"eTag": "\"8b2c14a2d07af16b499e7693ef67fb66\"", "size": 912889, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.631Z", "contentLength": 912889, "httpStatusCode": 200}', '4643a2a7-af9b-4472-a194-0a6d983b7252', NULL, '{}'),
	('86e1ab83-0a88-4a6e-9cdb-76d496cfcb05', 'markets', 'market-images/2/2.jpg', NULL, '2026-12-05 07:33:25.422954+00', '2026-12-06 15:08:23.684005+00', '2026-12-05 07:33:25.422954+00', '{"eTag": "\"b9b10feea9fa2b61fb70435f67cf4047\"", "size": 851334, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T15:08:23.679Z", "contentLength": 851334, "httpStatusCode": 200}', 'a4df1de5-5519-4039-9ec9-9e9900bbbf35', NULL, '{}'),
	('04187b96-dab4-4e90-98bc-2965e0861cec', 'products', 'product-images/vendor-3/01c1acfd-ac67-4c0d-ab08-fe402ffd244b.jpg', NULL, '2026-12-06 16:29:45.254802+00', '2026-12-06 16:29:45.254802+00', '2026-12-06 16:29:45.254802+00', '{"eTag": "\"16fbb63c1a2e43f275b25811e2f70c16\"", "size": 64525, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:29:45.251Z", "contentLength": 64525, "httpStatusCode": 200}', '6ebc6d75-ac45-4be9-9108-46bdb8ca18c7', NULL, '{}'),
	('5e865fde-9e1a-4c1f-bbc8-6c74c49e7d6a', 'products', 'product-images/vendor-3/74e852ff-b31e-42f0-8afd-c0696b049c0f.jpg', NULL, '2026-12-06 16:31:29.527019+00', '2026-12-06 16:31:29.527019+00', '2026-12-06 16:31:29.527019+00', '{"eTag": "\"1346a24789cbc160693c6d5b40560b39\"", "size": 57165, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:31:29.524Z", "contentLength": 57165, "httpStatusCode": 200}', '73bfb4c0-5fec-44eb-8e09-83143900a98b', NULL, '{}'),
	('20bb7696-53ba-45ba-a202-68a4cff41892', 'products', 'product-images/vendor-3/c6464a50-bd59-478d-8e70-142249f23b03.jpg', NULL, '2026-12-06 16:32:47.073273+00', '2026-12-06 16:32:47.073273+00', '2026-12-06 16:32:47.073273+00', '{"eTag": "\"6c9d91df49cafcb2dc84edd8bc670ba3\"", "size": 63324, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:32:47.070Z", "contentLength": 63324, "httpStatusCode": 200}', 'e570649b-5f22-47d9-adcf-76a90e3a540b', NULL, '{}'),
	('3f604fbd-e58f-4f4c-8d01-2a90e57eac68', 'products', 'product-images/vendor-3/5e47c0d9-9b63-422f-b8bd-80805329d122.jpg', NULL, '2026-12-06 16:34:15.614179+00', '2026-12-06 16:34:15.614179+00', '2026-12-06 16:34:15.614179+00', '{"eTag": "\"4078832ff8b7889dc629ed8d279086e7\"", "size": 69186, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:34:15.611Z", "contentLength": 69186, "httpStatusCode": 200}', '802454fa-13d5-498b-b777-5851bf89f056', NULL, '{}'),
	('f14dd554-a2d3-42c4-b918-1c5c95cf17f5', 'products', 'product-images/vendor-3/b89f089c-2936-488d-afff-9dd56b83f28c.jpg', NULL, '2026-12-06 16:34:57.15004+00', '2026-12-06 16:34:57.15004+00', '2026-12-06 16:34:57.15004+00', '{"eTag": "\"40bb093d2d1e71a3345d58d3073e84cf\"", "size": 62140, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:34:57.147Z", "contentLength": 62140, "httpStatusCode": 200}', '992f7ff7-e45b-4bd7-bc44-f0d39a896611', NULL, '{}'),
	('29af7704-e070-4240-a750-876a7dc83527', 'products', 'product-images/vendor-3/a716ad68-9b7a-4e7f-8a20-9faeb46eb203.jpg', NULL, '2026-12-06 16:35:46.901163+00', '2026-12-06 16:35:46.901163+00', '2026-12-06 16:35:46.901163+00', '{"eTag": "\"7231287b8466b96b4ff53f7cd2cfddf8\"", "size": 60187, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:35:46.898Z", "contentLength": 60187, "httpStatusCode": 200}', 'dcb173a0-82b3-417a-b4e0-52a7453633a6', NULL, '{}'),
	('40b5e558-8e5a-4411-95ab-67ce296409b8', 'products', 'product-images/vendor-4/40521ab6-27f6-491a-9ea1-acd04e6b7009.jpg', NULL, '2026-12-06 16:37:56.796406+00', '2026-12-06 16:37:56.796406+00', '2026-12-06 16:37:56.796406+00', '{"eTag": "\"c43437005ed65ae947fd5b65afb4fe4c\"", "size": 66371, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:37:56.794Z", "contentLength": 66371, "httpStatusCode": 200}', '0203e052-1847-46c2-a699-52818fe74da2', NULL, '{}'),
	('5637d287-c1f9-430a-8dd1-f2018dab4961', 'products', 'product-images/vendor-4/46347938-1796-4d84-bf3e-bab9c6df0f10.jpg', NULL, '2026-12-06 16:38:49.498773+00', '2026-12-06 16:38:49.498773+00', '2026-12-06 16:38:49.498773+00', '{"eTag": "\"68b54ac50236955d49e6b985c8a3d4f5\"", "size": 71902, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:38:49.496Z", "contentLength": 71902, "httpStatusCode": 200}', '5f4b5607-2bd5-49c6-87a0-9923d27a8dd7', NULL, '{}'),
	('4085afb4-34d2-4d51-b0dd-d2e36be5351a', 'products', 'product-images/vendor-4/b3a3dacc-dde5-4b75-9e0f-4734211cf61c.jpg', NULL, '2026-12-06 16:39:40.047695+00', '2026-12-06 16:39:40.047695+00', '2026-12-06 16:39:40.047695+00', '{"eTag": "\"e5edaf50604600e7ada8f77e184f99c1\"", "size": 54890, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:39:40.044Z", "contentLength": 54890, "httpStatusCode": 200}', '6568a6c9-7aa6-407a-979a-a558b4f6bd53', NULL, '{}'),
	('91942458-c1d3-42e2-b9bd-65e6c590ff45', 'products', 'product-images/vendor-4/3986a440-5997-4fd4-86c7-c87e7f7c8142.jpg', NULL, '2026-12-06 16:40:23.333191+00', '2026-12-06 16:40:23.333191+00', '2026-12-06 16:40:23.333191+00', '{"eTag": "\"f5ca1b17527eaf63cb22647114f0bf9a\"", "size": 59132, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:40:23.324Z", "contentLength": 59132, "httpStatusCode": 200}', '718930ce-a7a2-40fe-89ae-6e816e04092c', NULL, '{}'),
	('621c303b-eeab-490c-b84d-e1e79ea1797a', 'products', 'product-images/vendor-4/7cab309e-b1f9-4121-9bc4-9c8be54f00c8.jpg', NULL, '2026-12-06 16:41:16.39793+00', '2026-12-06 16:41:16.39793+00', '2026-12-06 16:41:16.39793+00', '{"eTag": "\"1eade3872114bf9cbc587d7c30301789\"", "size": 70917, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:41:16.394Z", "contentLength": 70917, "httpStatusCode": 200}', 'e4b1e852-077d-43d6-91b0-609108c0b74f', NULL, '{}'),
	('5825cc38-ab20-4838-a38f-992106c593de', 'products', 'product-images/vendor-4/22052362-e3eb-45af-b9eb-bece4d1e8479.jpg', NULL, '2026-12-06 16:42:13.553976+00', '2026-12-06 16:42:13.553976+00', '2026-12-06 16:42:13.553976+00', '{"eTag": "\"f73834053d39f4135e15a8063663e1d5\"", "size": 65931, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:42:13.550Z", "contentLength": 65931, "httpStatusCode": 200}', '3ed4d217-c964-4475-b089-831522f64c4d', NULL, '{}'),
	('1951e369-646c-4261-8ad4-5ece4a1cf775', 'products', 'product-images/vendor-5/cdb167bd-691f-4fe3-bd1a-8ce54bdd30e1.jpg', NULL, '2026-12-06 16:45:49.46116+00', '2026-12-06 16:45:49.46116+00', '2026-12-06 16:45:49.46116+00', '{"eTag": "\"4b79e788fdf141f4d8e81b8b90706ffd\"", "size": 55256, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:45:49.456Z", "contentLength": 55256, "httpStatusCode": 200}', '54fbf4a7-f01d-42a6-a7ce-fef12498beba', NULL, '{}'),
	('6034f6b7-0310-4acb-9e2e-959ace383d13', 'products', 'product-images/vendor-5/7c90e00e-5060-4391-a4a4-b89ffe4b5330.jpg', NULL, '2026-12-06 16:46:32.935103+00', '2026-12-06 16:46:32.935103+00', '2026-12-06 16:46:32.935103+00', '{"eTag": "\"736ccd608a35588f09447ae2f76f72a8\"", "size": 52677, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:46:32.931Z", "contentLength": 52677, "httpStatusCode": 200}', '7d022b25-7be0-477c-8b1e-10b85bc4e915', NULL, '{}'),
	('63e11a7a-9be6-4b35-a26f-e53e67c09ff8', 'products', 'product-images/vendor-5/0d7b86de-7563-4fba-b82e-c719ac940fd2.jpg', NULL, '2026-12-06 16:47:37.547531+00', '2026-12-06 16:47:37.547531+00', '2026-12-06 16:47:37.547531+00', '{"eTag": "\"062b3917f36e4b61546f2adb4f052cbd\"", "size": 32902, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:47:37.545Z", "contentLength": 32902, "httpStatusCode": 200}', '7b6dea54-4514-4e5f-af3e-cea698687c8c', NULL, '{}'),
	('1b179075-06e5-4874-9454-97c7e5525903', 'products', 'product-images/vendor-5/06f2a611-c0d2-4f43-b937-1b54c92059e0.jpg', NULL, '2026-12-06 16:48:22.930122+00', '2026-12-06 16:48:22.930122+00', '2026-12-06 16:48:22.930122+00', '{"eTag": "\"5b3e05001e5f56abeab2664f7f0f6358\"", "size": 30347, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:48:22.926Z", "contentLength": 30347, "httpStatusCode": 200}', 'b6eb4c5b-7290-48ca-b9c8-c992576b8a1c', NULL, '{}'),
	('1077e564-808b-4673-8547-202b2ab927b6', 'products', 'product-images/vendor-5/71233b9d-b524-4103-ac35-7751d6ed38d0.jpg', NULL, '2026-12-06 16:49:18.119834+00', '2026-12-06 16:49:18.119834+00', '2026-12-06 16:49:18.119834+00', '{"eTag": "\"2abb68f192a21995d2a74a19fdc7ff20\"", "size": 61564, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:49:18.116Z", "contentLength": 61564, "httpStatusCode": 200}', '739c22f8-d293-48ac-8032-0ec3e0bcb14e', NULL, '{}'),
	('4b097101-0410-4858-9ce1-a1028e99554e', 'products', 'product-images/vendor-5/551e94df-8e6f-48b8-94c1-abdc273cd2cc.jpg', NULL, '2026-12-06 16:50:05.6426+00', '2026-12-06 16:50:05.6426+00', '2026-12-06 16:50:05.6426+00', '{"eTag": "\"6ac5beec152284c6dbea283e20ebaf03\"", "size": 55568, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-06T16:50:05.635Z", "contentLength": 55568, "httpStatusCode": 200}', 'd3f72f24-b43e-4ecd-871d-7af27d90ce2e', NULL, '{}');


--
-- Data for Name: s3_multipart_uploads; Type: TABLE DATA; Schema: storage; Owner: -
--



--
-- Data for Name: s3_multipart_uploads_parts; Type: TABLE DATA; Schema: storage; Owner: -
--



--
-- Data for Name: vector_indexes; Type: TABLE DATA; Schema: storage; Owner: -
--



--
-- Data for Name: hooks; Type: TABLE DATA; Schema: supabase_functions; Owner: -
--



--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: auth; Owner: -
--

SELECT pg_catalog.setval('"auth"."refresh_tokens_id_seq"', 518, true);


--
-- Name: address_types_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."address_types_id_seq"', 6, true);


--
-- Name: addresses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."addresses_id_seq"', 1, true);


--
-- Name: cart_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."cart_items_id_seq"', 1, false);


--
-- Name: carts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."carts_id_seq"', 1, false);


--
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."categories_id_seq"', 9, true);


--
-- Name: country_calling_codes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."country_calling_codes_id_seq"', 1, true);


--
-- Name: markets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."markets_id_seq"', 3, true);


--
-- Name: order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."order_items_id_seq"', 1, false);


--
-- Name: orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."orders_id_seq"', 1, false);


--
-- Name: phone_otps_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."phone_otps_id_seq"', 5, true);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."products_id_seq"', 22, true);


--
-- Name: roles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."roles_id_seq"', 3, true);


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

SELECT pg_catalog.setval('"public"."vendor_orders_id_seq"', 1, false);


--
-- Name: vendors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."vendors_id_seq"', 11, true);


--
-- Name: hooks_id_seq; Type: SEQUENCE SET; Schema: supabase_functions; Owner: -
--

SELECT pg_catalog.setval('"supabase_functions"."hooks_id_seq"', 1, false);


--
-- PostgreSQL database dump complete
--

RESET ALL;
