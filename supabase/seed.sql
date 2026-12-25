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
	('00000000-0000-0000-0000-000000000000', '5fe9196d-2463-4f9a-a2d6-415f5086fb67', '{"action":"token_revoked","actor_id":"0a87b27f-8435-4bac-9745-d41da2675ad5","actor_username":"639160000000","actor_via_sso":false,"log_type":"token"}', '2026-12-06 16:57:10.937513+00', ''),
	('00000000-0000-0000-0000-000000000000', 'd690d9a6-5439-4030-91ca-30134b97462e', '{"action":"user_confirmation_requested","actor_id":"81271431-1395-41dc-bd66-d2d833f4ad77","actor_username":"639220000006","actor_via_sso":false,"log_type":"user","traits":{"provider":"phone"}}', '2026-12-13 04:08:34.214369+00', ''),
	('00000000-0000-0000-0000-000000000000', '9d5010b1-7a2c-4fc1-8406-770ad154f431', '{"action":"user_signedup","actor_id":"81271431-1395-41dc-bd66-d2d833f4ad77","actor_username":"639220000006","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 04:08:40.353721+00', ''),
	('00000000-0000-0000-0000-000000000000', 'c9e3c70f-83a5-442e-97c1-0d91fed2b5c7', '{"action":"logout","actor_id":"81271431-1395-41dc-bd66-d2d833f4ad77","actor_username":"639220000006","actor_via_sso":false,"log_type":"account"}', '2026-12-13 04:09:30.612301+00', ''),
	('00000000-0000-0000-0000-000000000000', 'c1256d47-8e58-4c67-807f-fd60accbb384', '{"action":"user_recovery_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 04:09:52.433392+00', ''),
	('00000000-0000-0000-0000-000000000000', '2bc8c741-0d52-4b07-873e-d297a5e12889', '{"action":"user_signedup","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 04:09:58.331514+00', ''),
	('00000000-0000-0000-0000-000000000000', '94fb9a0a-6bf7-4331-ba47-f27999fa9800', '{"action":"logout","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"account"}', '2026-12-13 04:20:34.761931+00', ''),
	('00000000-0000-0000-0000-000000000000', 'a04acae8-e0aa-4396-8d19-0ad6ba81408e', '{"action":"user_recovery_requested","actor_id":"76dbbdd6-cae3-446e-8755-d96a7df4a507","actor_username":"639210000005","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 04:20:46.198747+00', ''),
	('00000000-0000-0000-0000-000000000000', '442a8e1c-2e00-4ce6-abed-60727e7b90cc', '{"action":"user_signedup","actor_id":"76dbbdd6-cae3-446e-8755-d96a7df4a507","actor_username":"639210000005","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 04:20:51.049442+00', ''),
	('00000000-0000-0000-0000-000000000000', '15d8f103-a2b5-4deb-9d68-d803fbf74b97', '{"action":"logout","actor_id":"76dbbdd6-cae3-446e-8755-d96a7df4a507","actor_username":"639210000005","actor_via_sso":false,"log_type":"account"}', '2026-12-13 04:29:26.956898+00', ''),
	('00000000-0000-0000-0000-000000000000', '402d3aef-551e-4405-8750-9776b8d3d8a7', '{"action":"user_recovery_requested","actor_id":"81271431-1395-41dc-bd66-d2d833f4ad77","actor_username":"639220000006","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 04:29:43.442646+00', ''),
	('00000000-0000-0000-0000-000000000000', '505c0817-225a-43e7-990c-82423b59c310', '{"action":"user_signedup","actor_id":"81271431-1395-41dc-bd66-d2d833f4ad77","actor_username":"639220000006","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 04:29:48.147975+00', ''),
	('00000000-0000-0000-0000-000000000000', 'fd076849-f180-42ff-9082-265128f61e9f', '{"action":"user_recovery_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 06:54:42.387116+00', ''),
	('00000000-0000-0000-0000-000000000000', 'e3d367df-67ca-45ef-941c-715c252c3807', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 06:54:47.839+00', ''),
	('00000000-0000-0000-0000-000000000000', '4447c535-54c7-402d-a58f-66adf9655acf', '{"action":"logout","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"account"}', '2026-12-13 07:25:26.042151+00', ''),
	('00000000-0000-0000-0000-000000000000', '95de3db5-0341-4b6e-ac14-8ee595a2593d', '{"action":"user_recovery_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 07:26:22.358933+00', ''),
	('00000000-0000-0000-0000-000000000000', '9422d887-aa3f-406b-9ad1-c320b376337f', '{"action":"user_recovery_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 07:29:06.174059+00', ''),
	('00000000-0000-0000-0000-000000000000', 'd78966d2-f6de-4e5c-9ccd-680ffb6aa7a5', '{"action":"user_signedup","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 07:29:09.556554+00', ''),
	('00000000-0000-0000-0000-000000000000', 'a51d6e04-2128-48ee-a3d9-c9137623045d', '{"action":"user_recovery_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 07:29:47.380807+00', ''),
	('00000000-0000-0000-0000-000000000000', 'b1aca7f1-93b5-4467-8a28-7aa5e706322d', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 07:29:53.804717+00', ''),
	('00000000-0000-0000-0000-000000000000', '5bcf6c2d-b1c7-42ef-9fa3-94bb6f21781d', '{"action":"logout","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"account"}', '2026-12-13 07:33:18.518871+00', ''),
	('00000000-0000-0000-0000-000000000000', 'ac4adf65-c5d6-4934-b70d-e4ef4084bdb8', '{"action":"user_recovery_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 07:33:46.493189+00', ''),
	('00000000-0000-0000-0000-000000000000', '65f1f30a-c6d2-46db-8df1-f8454ad9a97f', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 07:33:50.21191+00', ''),
	('00000000-0000-0000-0000-000000000000', '46f7bf4c-391a-4754-a533-e02b00de9b90', '{"action":"logout","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"account"}', '2026-12-13 07:35:31.678105+00', ''),
	('00000000-0000-0000-0000-000000000000', 'a8fe6124-2663-479a-9538-b51a1b4e9ccd', '{"action":"user_recovery_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 07:35:53.996576+00', ''),
	('00000000-0000-0000-0000-000000000000', 'e6facc7e-0b69-4075-96ef-09ac3b357a50', '{"action":"user_signedup","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 07:35:58.137022+00', ''),
	('00000000-0000-0000-0000-000000000000', '674a77d6-a4bb-4a81-9de3-3a9829097794', '{"action":"user_recovery_requested","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 07:37:07.295325+00', ''),
	('00000000-0000-0000-0000-000000000000', 'cfe31f22-dea1-4561-91e5-9e82eb239471', '{"action":"user_signedup","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 07:37:21.844185+00', ''),
	('00000000-0000-0000-0000-000000000000', '4ecde7cf-386a-4b3b-adf8-cf9a004eb9b1', '{"action":"logout","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"account"}', '2026-12-13 07:40:00.760194+00', ''),
	('00000000-0000-0000-0000-000000000000', 'f7998359-575f-4040-9e39-e8a19508ef0f', '{"action":"user_recovery_requested","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 07:40:15.986875+00', ''),
	('00000000-0000-0000-0000-000000000000', '91407f4d-42ca-47f0-80ca-836a613f26e4', '{"action":"user_signedup","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 07:40:19.978409+00', ''),
	('00000000-0000-0000-0000-000000000000', 'df699f2e-b1af-4ab5-a648-9fd26f574f6d', '{"action":"logout","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"account"}', '2026-12-13 07:40:46.583003+00', ''),
	('00000000-0000-0000-0000-000000000000', 'b174b371-474b-4867-b405-04b06a7a1d96', '{"action":"user_recovery_requested","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 07:40:56.416561+00', ''),
	('00000000-0000-0000-0000-000000000000', 'cec36b14-ef35-4f32-bbd6-791667b42378', '{"action":"user_signedup","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 07:41:01.237026+00', ''),
	('00000000-0000-0000-0000-000000000000', 'c59c2a91-aa84-483d-871a-e45fcdeb4c61', '{"action":"logout","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"account"}', '2026-12-13 07:42:36.551243+00', ''),
	('00000000-0000-0000-0000-000000000000', '996446b3-d8eb-4edc-94b9-740aa4e96f77', '{"action":"logout","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"account"}', '2026-12-13 07:42:38.961662+00', ''),
	('00000000-0000-0000-0000-000000000000', '5a2f9123-ebf5-4a4e-a191-e8a3713b640b', '{"action":"user_recovery_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 07:42:46.285859+00', ''),
	('00000000-0000-0000-0000-000000000000', '4ac5816e-a4e9-48f2-abcf-405c64e49373', '{"action":"user_signedup","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 07:42:49.994532+00', ''),
	('00000000-0000-0000-0000-000000000000', '6e576987-31c0-42e0-9af4-28d3b7f9bc11', '{"action":"logout","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"account"}', '2026-12-13 07:43:39.575606+00', ''),
	('00000000-0000-0000-0000-000000000000', '0ae51025-98e0-4c92-a3ef-d184f09cfe02', '{"action":"user_recovery_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 07:44:06.801523+00', ''),
	('00000000-0000-0000-0000-000000000000', '17bb75c6-db4f-4264-819d-e08d257c6de9', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 07:44:11.097062+00', ''),
	('00000000-0000-0000-0000-000000000000', '30c46664-34e4-42d8-b10e-8c8234cb126d', '{"action":"logout","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"account"}', '2026-12-13 08:13:54.200559+00', ''),
	('00000000-0000-0000-0000-000000000000', '60f5a9b3-ead7-4dd7-a60e-6d3cccec142d', '{"action":"user_recovery_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 08:14:52.534239+00', ''),
	('00000000-0000-0000-0000-000000000000', 'fd4c682c-fee9-4ba9-a2a2-6b43fca736fe', '{"action":"user_signedup","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 08:14:56.538416+00', ''),
	('00000000-0000-0000-0000-000000000000', 'db1df174-d782-4b7b-905c-1406d3fe5373', '{"action":"user_recovery_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 15:23:49.413675+00', ''),
	('00000000-0000-0000-0000-000000000000', '30c3e78c-fcd7-4eb5-b18f-188281be97d7', '{"action":"user_signedup","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 15:23:53.70627+00', ''),
	('00000000-0000-0000-0000-000000000000', '9cd437e4-e4ec-4f15-8b06-b3e751059c0e', '{"action":"user_recovery_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-13 15:41:21.378473+00', ''),
	('00000000-0000-0000-0000-000000000000', '613794a4-ba23-48e0-8589-464c33a7eccb', '{"action":"user_signedup","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-13 15:41:27.029852+00', ''),
	('00000000-0000-0000-0000-000000000000', '43b16bc9-01f9-4936-8d79-30584643e694', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 16:26:08.144252+00', ''),
	('00000000-0000-0000-0000-000000000000', '4a3abb07-3f86-4a3e-bfe9-0ded3bca18ad', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 16:26:08.145608+00', ''),
	('00000000-0000-0000-0000-000000000000', '4a442c9f-073c-413b-b1b9-6331361aa878', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 16:39:41.243507+00', ''),
	('00000000-0000-0000-0000-000000000000', '72c58ddd-1ae6-4fa0-98d7-f067a6556605', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 16:39:41.24449+00', ''),
	('00000000-0000-0000-0000-000000000000', '0c55a269-aa58-4c51-80d4-133b4decd157', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 17:48:16.522286+00', ''),
	('00000000-0000-0000-0000-000000000000', 'f5398cc9-fce8-4cd1-a140-e5ef75fe0338', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 17:48:16.523501+00', ''),
	('00000000-0000-0000-0000-000000000000', 'ab0e5fc3-44c3-4c9b-b0bb-b7730731db4f', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 19:00:23.08388+00', ''),
	('00000000-0000-0000-0000-000000000000', '94df9571-21e7-409e-9686-d65bb5f127ec', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 19:00:23.085042+00', ''),
	('00000000-0000-0000-0000-000000000000', 'bc435f1a-b49a-4c87-9c16-fafc3e26f6f3', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 20:01:16.814816+00', ''),
	('00000000-0000-0000-0000-000000000000', '8223262b-7b36-4be3-92f8-d857cc916529', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 20:01:16.815912+00', ''),
	('00000000-0000-0000-0000-000000000000', '0a590fc2-dfef-4d1d-921e-9df28868d712', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 21:01:53.527012+00', ''),
	('00000000-0000-0000-0000-000000000000', 'cecba620-9731-44ac-a4c0-7011d92550dc', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 21:01:53.528123+00', ''),
	('00000000-0000-0000-0000-000000000000', 'e09a1d8b-f95d-4a16-bb62-c9d8e5a5680e', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 22:03:29.479905+00', ''),
	('00000000-0000-0000-0000-000000000000', '978f31fc-5ca0-4125-b978-03974305887c', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 22:03:29.481056+00', ''),
	('00000000-0000-0000-0000-000000000000', '299d9feb-353c-490a-8237-76f19528edec', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 23:04:26.698825+00', ''),
	('00000000-0000-0000-0000-000000000000', '4028251f-7810-41bc-a4bf-6a2050019fc3', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-13 23:04:26.699794+00', ''),
	('00000000-0000-0000-0000-000000000000', '656c7240-4013-43e0-b1cf-e588a1b205f7', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 00:16:20.005569+00', ''),
	('00000000-0000-0000-0000-000000000000', '6403e5e1-44d2-4b03-9677-1c0a55f49790', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 00:16:20.006532+00', ''),
	('00000000-0000-0000-0000-000000000000', '3abf12fb-0d57-4028-be55-8c5cc75e9043', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 01:21:27.286366+00', ''),
	('00000000-0000-0000-0000-000000000000', '091d5d5e-df18-44a7-a4d2-2e1e680cf90b', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 01:21:27.287262+00', ''),
	('00000000-0000-0000-0000-000000000000', '6f4d5a5e-fe91-4072-921f-10587fcbe2d1', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 02:06:56.012048+00', ''),
	('00000000-0000-0000-0000-000000000000', '654ff8ed-5859-4f53-a755-67d1e876f400', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 02:06:56.013352+00', ''),
	('00000000-0000-0000-0000-000000000000', '344907b5-845b-4c54-b45f-f5cf19eb1c36', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 03:07:18.729694+00', ''),
	('00000000-0000-0000-0000-000000000000', '4b7fd8df-6215-4e1a-ad05-994401f7ef63', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 03:07:18.731447+00', ''),
	('00000000-0000-0000-0000-000000000000', '076d3ca9-ee99-499c-a22d-2390f34ea3e4', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 04:06:03.769644+00', ''),
	('00000000-0000-0000-0000-000000000000', '1453a348-53e6-471d-8fc2-eccfb0a4238c', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 04:06:03.770646+00', ''),
	('00000000-0000-0000-0000-000000000000', '08bcba64-c419-401b-b0a0-93b06df1a1cc', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 05:04:04.549619+00', ''),
	('00000000-0000-0000-0000-000000000000', 'adbd4403-45a3-4be4-93e5-2ad196719ca1', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 05:04:04.550841+00', ''),
	('00000000-0000-0000-0000-000000000000', '9803977c-d11a-4dc9-9cc9-2498edc97195', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 06:02:21.128526+00', ''),
	('00000000-0000-0000-0000-000000000000', '20978b8d-dc23-4f58-853b-bd102c092e01', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 06:02:21.129807+00', ''),
	('00000000-0000-0000-0000-000000000000', '9f94d51d-b0dd-402b-b8b2-9434021e531f', '{"action":"token_refreshed","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 06:04:17.212242+00', ''),
	('00000000-0000-0000-0000-000000000000', '4b431d63-36de-4f0e-937d-7d0c2450dbd0', '{"action":"token_revoked","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"token"}', '2026-12-14 06:04:17.213446+00', ''),
	('00000000-0000-0000-0000-000000000000', 'e816942e-c436-488f-ae86-92a5fa1021d0', '{"action":"logout","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"account"}', '2026-12-14 06:10:37.672142+00', ''),
	('00000000-0000-0000-0000-000000000000', '00385a73-cf72-442b-8c34-f762d157c0be', '{"action":"user_recovery_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-14 06:10:58.118497+00', ''),
	('00000000-0000-0000-0000-000000000000', '775cbd0d-4894-48da-b747-cb6787470e67', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-14 06:11:02.060082+00', ''),
	('00000000-0000-0000-0000-000000000000', '100cd0e7-5dd1-42bb-8437-7ab23683c0f6', '{"action":"logout","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"account"}', '2026-12-14 06:22:33.165756+00', ''),
	('00000000-0000-0000-0000-000000000000', 'fee708de-312b-424b-8a1e-6eab974c3397', '{"action":"user_recovery_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-14 06:22:49.665777+00', ''),
	('00000000-0000-0000-0000-000000000000', '346bc3c2-6b25-4233-a3d3-ce37a37c08cf', '{"action":"user_signedup","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-14 06:22:58.977288+00', ''),
	('00000000-0000-0000-0000-000000000000', 'a702d75b-1f7b-4479-a5c2-27067a9463bf', '{"action":"logout","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"account"}', '2026-12-14 06:24:50.248046+00', ''),
	('00000000-0000-0000-0000-000000000000', 'b0131160-9fc0-4c91-be89-4a99666e11fe', '{"action":"user_recovery_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-14 06:25:01.321833+00', ''),
	('00000000-0000-0000-0000-000000000000', 'f1c6f34a-63e8-4adc-a63e-1656ce4ce184', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-14 06:25:48.525122+00', ''),
	('00000000-0000-0000-0000-000000000000', '333245d3-c7a7-440d-b03b-1567585bf5ef', '{"action":"token_refreshed","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"token"}', '2026-12-14 07:24:02.281063+00', ''),
	('00000000-0000-0000-0000-000000000000', 'dea986a4-5fb1-4f1c-ad17-4d1fb84d83f4', '{"action":"token_revoked","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"token"}', '2026-12-14 07:24:02.282508+00', ''),
	('00000000-0000-0000-0000-000000000000', 'd701b65c-9ff0-436e-89fd-49713499e21d', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"email","user_email":"profile-storage-72ba6fd4-6584-4b5a-9c64-6d64cec0a9cf@example.invalid","user_id":"23c7de7b-7bde-45f1-b3c1-a3503cae0ec8","user_phone":""}}', '2026-12-14 07:52:51.302702+00', ''),
	('00000000-0000-0000-0000-000000000000', '6fa8ca8a-7bda-4a0d-880c-51bed781e020', '{"action":"login","actor_id":"23c7de7b-7bde-45f1-b3c1-a3503cae0ec8","actor_username":"profile-storage-72ba6fd4-6584-4b5a-9c64-6d64cec0a9cf@example.invalid","actor_via_sso":false,"log_type":"account","traits":{"provider":"email"}}', '2026-12-14 07:52:51.452402+00', ''),
	('00000000-0000-0000-0000-000000000000', '3ba6f754-a517-4747-bbf6-d8ce0e548b77', '{"action":"user_deleted","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"user_email":"profile-storage-72ba6fd4-6584-4b5a-9c64-6d64cec0a9cf@example.invalid","user_id":"23c7de7b-7bde-45f1-b3c1-a3503cae0ec8","user_phone":""}}', '2026-12-14 07:52:51.579455+00', ''),
	('00000000-0000-0000-0000-000000000000', '944ae0eb-6f6a-4395-847a-13f30890a7d9', '{"action":"token_refreshed","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"token"}', '2026-12-14 09:33:28.255957+00', ''),
	('00000000-0000-0000-0000-000000000000', '6f34d036-100d-4cbc-aaef-4c2e6b89c922', '{"action":"token_revoked","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"token"}', '2026-12-14 09:33:28.257188+00', ''),
	('00000000-0000-0000-0000-000000000000', '681dd849-72f3-4084-b177-aeaa79f185f5', '{"action":"logout","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"account"}', '2026-12-14 09:35:44.312793+00', ''),
	('00000000-0000-0000-0000-000000000000', '61d88aec-1113-48e3-9bac-0969932cd6a5', '{"action":"user_recovery_requested","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-14 09:35:54.654264+00', ''),
	('00000000-0000-0000-0000-000000000000', '05cc4803-7d8a-4dbf-a107-0632050b26bd', '{"action":"user_signedup","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-14 09:35:59.020329+00', ''),
	('00000000-0000-0000-0000-000000000000', '576731de-fa36-4c03-84d3-b897cfec9fb6', '{"action":"logout","actor_id":"910c080c-64de-42dd-a109-69eb70b72b3b","actor_username":"639180000002","actor_via_sso":false,"log_type":"account"}', '2026-12-14 09:40:27.171319+00', ''),
	('00000000-0000-0000-0000-000000000000', '05afae6a-91be-4cb3-b187-721c64ef6b5c', '{"action":"user_recovery_requested","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-14 09:40:38.689234+00', ''),
	('00000000-0000-0000-0000-000000000000', '18962b6a-0b4a-49d1-9d10-ee3810bd66e3', '{"action":"user_signedup","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-14 09:40:42.881368+00', ''),
	('00000000-0000-0000-0000-000000000000', 'c51a9862-7462-4fc4-97e5-527cf33554cd', '{"action":"logout","actor_id":"70089765-9427-42a1-9375-af773c4c7594","actor_username":"639190000003","actor_via_sso":false,"log_type":"account"}', '2026-12-14 09:41:46.406511+00', ''),
	('00000000-0000-0000-0000-000000000000', '91013fa4-5767-4745-8986-fc071c3e1d87', '{"action":"user_recovery_requested","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-14 09:41:57.327512+00', ''),
	('00000000-0000-0000-0000-000000000000', '70b4d876-8d18-4cbb-94f9-82cbb1d70837', '{"action":"user_signedup","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-14 09:42:01.464787+00', ''),
	('00000000-0000-0000-0000-000000000000', '547746c3-996a-4444-928c-b9ba71da8992', '{"action":"logout","actor_id":"e4beb2b3-d335-4f02-bd4b-76fcf3e6539c","actor_username":"639170000001","actor_via_sso":false,"log_type":"account"}', '2026-12-14 09:42:41.850478+00', ''),
	('00000000-0000-0000-0000-000000000000', '7f171b70-645b-4499-a776-3a4ccbb51baa', '{"action":"user_recovery_requested","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-14 09:42:51.198072+00', ''),
	('00000000-0000-0000-0000-000000000000', '14d22c34-1759-4674-a5ff-4a1ea696c974', '{"action":"user_signedup","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-14 09:42:55.671621+00', ''),
	('00000000-0000-0000-0000-000000000000', 'af14bfa9-62b4-479f-b0a1-e8e11037e76b', '{"action":"logout","actor_id":"ac5303f8-82f4-45bb-91cf-9ecfaa950ffc","actor_username":"639200000004","actor_via_sso":false,"log_type":"account"}', '2026-12-14 09:43:51.104661+00', ''),
	('00000000-0000-0000-0000-000000000000', '10bf58d2-4e87-42b8-9011-dd27f845f7b5', '{"action":"user_recovery_requested","actor_id":"76dbbdd6-cae3-446e-8755-d96a7df4a507","actor_username":"639210000005","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-14 09:44:06.320771+00', ''),
	('00000000-0000-0000-0000-000000000000', 'f33b30bb-a800-4ca9-9e97-00a1bab9db79', '{"action":"user_signedup","actor_id":"76dbbdd6-cae3-446e-8755-d96a7df4a507","actor_username":"639210000005","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-14 09:44:10.268589+00', ''),
	('00000000-0000-0000-0000-000000000000', '40011d36-ab0a-48fa-b7d9-4bd63df11c76', '{"action":"logout","actor_id":"76dbbdd6-cae3-446e-8755-d96a7df4a507","actor_username":"639210000005","actor_via_sso":false,"log_type":"account"}', '2026-12-14 09:44:36.032199+00', ''),
	('00000000-0000-0000-0000-000000000000', '94d43d83-4d0d-45a9-b9d7-24cf19696292', '{"action":"user_recovery_requested","actor_id":"81271431-1395-41dc-bd66-d2d833f4ad77","actor_username":"639220000006","actor_via_sso":false,"log_type":"user","traits":{"channel":"sms"}}', '2026-12-14 09:44:52.14477+00', ''),
	('00000000-0000-0000-0000-000000000000', 'f5b3e057-6ffe-4073-ba44-2ac0b39cc22a', '{"action":"user_signedup","actor_id":"81271431-1395-41dc-bd66-d2d833f4ad77","actor_username":"639220000006","actor_via_sso":false,"log_type":"team","traits":{"provider":"phone"}}', '2026-12-14 09:44:56.246096+00', '');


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
	('00000000-0000-0000-0000-000000000000', '0a87b27f-8435-4bac-9745-d41da2675ad5', 'authenticated', 'authenticated', NULL, '$2a$10$Usq1YAOFcCCf7lyx2qptou.8C3mEhOwheODEZaZzoxkYRRKGT2tOW', NULL, NULL, '', '2026-12-06 15:11:06.780935+00', '', NULL, '', '', NULL, '2026-12-06 15:11:11.884086+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "0a87b27f-8435-4bac-9745-d41da2675ad5", "email_verified": false, "phone_verified": false}', NULL, '2026-12-06 15:09:45.963396+00', '2026-12-06 16:57:10.940263+00', '639160000000', '2026-12-06 15:11:11.879673+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '70089765-9427-42a1-9375-af773c4c7594', 'authenticated', 'authenticated', NULL, '$2a$10$.cImRQjhmblKy.1H/AzFNeHvdZs854Lr9Mx3nbVQqzGz4eGjwo1g.', NULL, NULL, '', '2026-12-14 09:40:38.690096+00', '', NULL, '', '', NULL, '2026-12-14 09:40:42.887477+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "70089765-9427-42a1-9375-af773c4c7594", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:37:16.209762+00', '2026-12-14 09:40:42.889841+00', '639190000003', '2026-12-14 09:40:42.883745+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'authenticated', 'authenticated', NULL, '$2a$10$MQ00.Mf3SRGlnvMvSDWt8uLLG74EpHR4rLV0CtQA7IkzKSl99SKny', NULL, NULL, '', '2026-12-14 09:44:06.321683+00', '', NULL, '', '', NULL, '2026-12-14 09:44:10.273803+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "76dbbdd6-cae3-446e-8755-d96a7df4a507", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:50:58.150478+00', '2026-12-14 09:44:10.276178+00', '639210000005', '2026-12-14 09:44:10.269858+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'authenticated', 'authenticated', NULL, '$2a$10$JBXuOIMQ3ttQWwGhoUjRLeaSH2cs6KbmlhajJ2LBQR1yIiiyq2Cga', NULL, NULL, '', '2026-12-14 09:41:57.328358+00', '', NULL, '', '', NULL, '2026-12-14 09:42:01.468115+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "e4beb2b3-d335-4f02-bd4b-76fcf3e6539c", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:35:13.64232+00', '2026-12-14 09:42:01.470195+00', '639170000001', '2026-12-14 09:42:01.465453+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '910c080c-64de-42dd-a109-69eb70b72b3b', 'authenticated', 'authenticated', NULL, '$2a$10$HfTmMM7D9/qC2bkjUsSm2e0dBc2I7inMjnUW9SItY269ZDpN5MFM2', NULL, NULL, '', '2026-12-14 09:35:54.655184+00', '', NULL, '', '', NULL, '2026-12-14 09:35:59.02437+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "910c080c-64de-42dd-a109-69eb70b72b3b", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:35:57.628638+00', '2026-12-14 09:35:59.027137+00', '639180000002', '2026-12-14 09:35:59.021182+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'authenticated', 'authenticated', NULL, '$2a$10$fKwsFKLwCvvaF8fANbfte.iHyAMxO.DTcYtX1TqlYw6NPdjXQCmPG', NULL, NULL, '', '2026-12-14 09:42:51.198855+00', '', NULL, '', '', NULL, '2026-12-14 09:42:55.676776+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "ac5303f8-82f4-45bb-91cf-9ecfaa950ffc", "email_verified": false, "phone_verified": false}', NULL, '2026-12-05 07:49:55.768646+00', '2026-12-14 09:42:55.679096+00', '639200000004', '2026-12-14 09:42:55.673055+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false),
	('00000000-0000-0000-0000-000000000000', '81271431-1395-41dc-bd66-d2d833f4ad77', 'authenticated', 'authenticated', NULL, '$2a$10$vXpt10WkReiuxAyeSWd0J.SZzaUCb.qqy2AawBV4vP66HosAvJJtW', NULL, NULL, '', '2026-12-14 09:44:52.145489+00', '', NULL, '', '', NULL, '2026-12-14 09:44:56.250893+00', '{"provider": "phone", "providers": ["phone"]}', '{"sub": "81271431-1395-41dc-bd66-d2d833f4ad77", "email_verified": false, "phone_verified": false}', NULL, '2026-12-13 04:08:34.20702+00', '2026-12-14 09:44:56.253171+00', '639220000006', '2026-12-14 09:44:56.246914+00', '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false);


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
	('81271431-1395-41dc-bd66-d2d833f4ad77', '81271431-1395-41dc-bd66-d2d833f4ad77', '{"sub": "81271431-1395-41dc-bd66-d2d833f4ad77", "email_verified": false, "phone_verified": false}', 'phone', '2026-12-13 04:08:34.211636+00', '2026-12-13 04:08:34.211662+00', '2026-12-13 04:08:34.211662+00', 'f7079cba-b83f-4ce8-9675-90a5cc88a530');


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
	('0a2f9e0a-de6a-4829-80f4-b0b422137e1e', '0a87b27f-8435-4bac-9745-d41da2675ad5', '2026-12-06 15:11:11.884291+00', '2026-12-06 16:57:10.942072+00', NULL, 'aal1', NULL, '2026-12-06 16:57:10.941975', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '172.18.0.1', NULL, NULL, NULL, NULL, NULL),
	('a2ecb6e0-5794-497c-81ab-38bf8fd524d7', '81271431-1395-41dc-bd66-d2d833f4ad77', '2026-12-13 04:29:48.153693+00', '2026-12-13 04:29:48.153693+00', NULL, 'aal1', NULL, NULL, 'okhttp/4.9.2', '172.18.0.1', NULL, NULL, NULL, NULL, NULL),
	('0f9f6138-9e84-4c17-b578-ab31d232e530', '81271431-1395-41dc-bd66-d2d833f4ad77', '2026-12-14 09:44:56.250978+00', '2026-12-14 09:44:56.250978+00', NULL, 'aal1', NULL, NULL, 'okhttp/4.9.2', '172.18.0.1', NULL, NULL, NULL, NULL, NULL);


--
-- Data for Name: mfa_amr_claims; Type: TABLE DATA; Schema: auth; Owner: -
--

INSERT INTO "auth"."mfa_amr_claims" ("session_id", "created_at", "updated_at", "authentication_method", "id") VALUES
	('0a2f9e0a-de6a-4829-80f4-b0b422137e1e', '2026-12-06 15:11:11.887835+00', '2026-12-06 15:11:11.887835+00', 'otp', 'e9f6052b-478c-4ab9-9f2d-72556f82a639'),
	('a2ecb6e0-5794-497c-81ab-38bf8fd524d7', '2026-12-13 04:29:48.156911+00', '2026-12-13 04:29:48.156911+00', 'otp', 'ff909c7e-2cc1-417e-9345-613abb3f4618'),
	('0f9f6138-9e84-4c17-b578-ab31d232e530', '2026-12-14 09:44:56.253518+00', '2026-12-14 09:44:56.253518+00', 'otp', 'e37ef9bd-ed46-46e6-b8f6-9029a20e6276');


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
	('00000000-0000-0000-0000-000000000000', 497, 'hgaaxlqzslm2', '0a87b27f-8435-4bac-9745-d41da2675ad5', true, '2026-12-06 15:11:11.885577+00', '2026-12-06 16:57:10.938323+00', NULL, '0a2f9e0a-de6a-4829-80f4-b0b422137e1e'),
	('00000000-0000-0000-0000-000000000000', 518, 'theyiwjwmzlf', '0a87b27f-8435-4bac-9745-d41da2675ad5', false, '2026-12-06 16:57:10.939172+00', '2026-12-06 16:57:10.939172+00', 'hgaaxlqzslm2', '0a2f9e0a-de6a-4829-80f4-b0b422137e1e'),
	('00000000-0000-0000-0000-000000000000', 522, 'ggzgledyfok6', '81271431-1395-41dc-bd66-d2d833f4ad77', false, '2026-12-13 04:29:48.155059+00', '2026-12-13 04:29:48.155059+00', NULL, 'a2ecb6e0-5794-497c-81ab-38bf8fd524d7'),
	('00000000-0000-0000-0000-000000000000', 563, 'u7clfaxkz4hj', '81271431-1395-41dc-bd66-d2d833f4ad77', false, '2026-12-14 09:44:56.252006+00', '2026-12-14 09:44:56.252006+00', NULL, '0f9f6138-9e84-4c17-b578-ab31d232e530');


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
	('active', '0a87b27f-8435-4bac-9745-d41da2675ad5', 'Admin', 'Admin', NULL, NULL, '+639160000000', NULL, NULL),
	('active', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', 'Mariel', 'Villanueva', NULL, NULL, '+639170000001', 'profile-images/e4beb2b3-d335-4f02-bd4b-76fcf3e6539c/1797240912403.jpeg', '1987-05-14'),
	('active', '910c080c-64de-42dd-a109-69eb70b72b3b', 'Jomar', 'Bautista', NULL, NULL, '+639180000002', 'profile-images/910c080c-64de-42dd-a109-69eb70b72b3b/1797241013370.jpeg', '1984-08-23'),
	('active', '70089765-9427-42a1-9375-af773c4c7594', 'Rica', 'Manalo', NULL, NULL, '+639190000003', 'profile-images/70089765-9427-42a1-9375-af773c4c7594/1797241273121.jpeg', '1981-11-09'),
	('active', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'John', 'Mendoza', NULL, NULL, '+639200000004', 'profile-images/ac5303f8-82f4-45bb-91cf-9ecfaa950ffc/1797241423899.jpeg', NULL),
	('active', '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'Mark', 'Garcia', NULL, NULL, '+639210000005', 'profile-images/76dbbdd6-cae3-446e-8755-d96a7df4a507/1797241470769.jpeg', NULL),
	('active', '81271431-1395-41dc-bd66-d2d833f4ad77', 'Camille', 'Dizon', NULL, NULL, '+639220000006', 'profile-images/81271431-1395-41dc-bd66-d2d833f4ad77/1797241534399.jpeg', NULL);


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

INSERT INTO "public"."products" ("id", "vendor_id", "name", "category", "price", "unit", "created_at", "image_path", "stock", "status", "description", "allows_portions") VALUES
	(13, 4, 'Whole Dressed Chicken', 5, 200, 2, '2026-12-06 16:39:40.065583+00', 'product-images/vendor-4/b3a3dacc-dde5-4b75-9e0f-4734211cf61c.jpg', 35.000, 'active', NULL, false),
	(17, 5, 'Well-Milled Rice', 6, 52, 2, '2026-12-06 16:45:49.47925+00', 'product-images/vendor-5/cdb167bd-691f-4fe3-bd1a-8ce54bdd30e1.jpg', 100.000, 'active', NULL, false),
	(19, 5, 'Medium White Eggs', 1, 8, 3, '2026-12-06 16:47:37.565596+00', 'product-images/vendor-5/0d7b86de-7563-4fba-b82e-c719ac940fd2.jpg', 180.000, 'active', NULL, false),
	(20, 5, 'Large White Eggs', 1, 9, 3, '2026-12-06 16:48:22.949701+00', 'product-images/vendor-5/06f2a611-c0d2-4f43-b937-1b54c92059e0.jpg', 150.000, 'active', NULL, false),
	(7, 3, 'Native Pechay', 9, 80, 2, '2026-12-06 16:32:47.085582+00', 'product-images/vendor-3/c6464a50-bd59-478d-8e70-142249f23b03.jpg', 15.000, 'active', NULL, true),
	(9, 3, 'Calamansi', 2, 80, 2, '2026-12-06 16:34:57.163143+00', 'product-images/vendor-3/b89f089c-2936-488d-afff-9dd56b83f28c.jpg', 20.000, 'active', NULL, true),
	(16, 4, 'Round Scad (Galunggong)', 7, 240, 2, '2026-12-06 16:42:13.5743+00', 'product-images/vendor-4/22052362-e3eb-45af-b9eb-bece4d1e8479.jpg', 20.000, 'active', NULL, true),
	(14, 4, 'Chicken Drumsticks', 5, 220, 2, '2026-12-06 16:40:23.367075+00', 'product-images/vendor-4/3986a440-5997-4fd4-86c7-c87e7f7c8142.jpg', 20.000, 'active', NULL, true),
	(12, 4, 'Pork Shoulder (Kasim)', 3, 250, 2, '2026-12-06 16:38:49.519209+00', 'product-images/vendor-4/46347938-1796-4d84-bf3e-bab9c6df0f10.jpg', 25.000, 'active', NULL, true),
	(22, 5, 'Garlic (Bawang)', 8, 140, 2, '2026-12-06 16:50:05.663617+00', 'product-images/vendor-5/551e94df-8e6f-48b8-94c1-abdc273cd2cc.jpg', 25.000, 'active', NULL, true),
	(21, 5, 'Red Onion (Sibuyas)', 8, 140, 2, '2026-12-06 16:49:18.136189+00', 'product-images/vendor-5/71233b9d-b524-4103-ac35-7751d6ed38d0.jpg', 20.000, 'active', NULL, true),
	(5, 3, 'Eggplant (Talong)', 9, 80, 2, '2026-12-06 16:29:45.271473+00', 'product-images/vendor-3/01c1acfd-ac67-4c0d-ab08-fe402ffd244b.jpg', 24.500, 'active', NULL, true),
	(18, 5, 'Premium Rice', 6, 58, 2, '2026-12-06 16:46:32.953552+00', 'product-images/vendor-5/7c90e00e-5060-4391-a4a4-b89ffe4b5330.jpg', 78.000, 'active', NULL, false),
	(11, 4, 'Pork Belly (Liempo)', 3, 260, 2, '2026-12-06 16:37:56.823164+00', 'product-images/vendor-4/40521ab6-27f6-491a-9ea1-acd04e6b7009.jpg', 29.500, 'active', NULL, true),
	(15, 4, 'Milkfish (Bangus)', 7, 200, 2, '2026-12-06 16:41:16.417334+00', 'product-images/vendor-4/7cab309e-b1f9-4121-9bc4-9c8be54f00c8.jpg', 23.000, 'active', NULL, true),
	(8, 3, 'Saba Banana', 2, 45, 2, '2026-12-06 16:34:15.645656+00', 'product-images/vendor-3/5e47c0d9-9b63-422f-b8bd-80805329d122.jpg', 33.000, 'active', NULL, true),
	(6, 3, 'Tomato', 9, 100, 2, '2026-12-06 16:31:29.549987+00', 'product-images/vendor-3/74e852ff-b31e-42f0-8afd-c0696b049c0f.jpg', 29.000, 'active', NULL, true),
	(10, 3, 'Ripe Papaya', 2, 60, 2, '2026-12-06 16:35:46.92692+00', 'product-images/vendor-3/dc7cd8f4-5bd5-46b7-b06c-e1c33a8673fe.jpg', 24.750, 'active', NULL, true),
	(23, 3, 'Just test', 2, 80, 2, '2026-12-14 07:21:19.613234+00', NULL, 0.000, 'deleted', NULL, false),
	(24, 3, 'Just test', 2, 50, 2, '2026-12-14 07:24:21.5613+00', NULL, 0.000, 'deleted', NULL, false);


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

INSERT INTO "public"."orders" ("id", "user_id", "order_number", "status", "total_amount", "payment_method", "payment_status", "shipping_address_id", "created_at", "fulfillment", "delivery_fee", "delivery_address_snapshot", "pickup_market_name", "vendor_name_snapshot", "checkout_key") VALUES
	(1, 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'ORD-000001', 'pending_payment', 200, 'cash_on_pickup', 'pending', NULL, '2026-12-13 04:14:20.241536', 'pickup', 0, NULL, 'New Albay', 'Jomar Bautista', 'e2858303-0e1e-4a56-9963-0bbff299599b'),
	(2, 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', 'ORD-000002', 'pending_payment', 140, 'cash_on_delivery', 'pending', 2, '2026-12-13 04:19:37.521605', 'delivery', 50, '{"city": "Legazpi", "barangay": "Bitano", "province": "Albay", "postal_code": "4500", "street_address": "Guyabano Street"}', 'Legazpi City', 'Mariel Villanueva', 'd6abe8ec-bb51-45ca-82f9-6ca5dee93768'),
	(3, '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'ORD-000003', 'pending_payment', 116, 'cash_on_pickup', 'pending', NULL, '2026-12-13 04:26:21.093048', 'pickup', 0, NULL, 'Daraga', 'Rica Manalo', '74568777-81ac-4a00-8ef1-92d381e48ea6'),
	(4, '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'ORD-000004', 'pending_payment', 380, 'cash_on_delivery', 'pending', 3, '2026-12-13 04:28:32.730984', 'delivery', 50, '{"city": "Legazpi", "barangay": "Estanza", "province": "Albay", "postal_code": "4500", "street_address": "Emilio Jacinto Street"}', 'New Albay', 'Jomar Bautista', 'c039504d-f19c-487f-9e65-809f941a7c3a'),
	(5, '76dbbdd6-cae3-446e-8755-d96a7df4a507', 'ORD-000005', 'pending_payment', 190, 'cash_on_delivery', 'pending', 3, '2026-12-13 04:29:10.495652', 'delivery', 50, '{"city": "Legazpi", "barangay": "Estanza", "province": "Albay", "postal_code": "4500", "street_address": "Emilio Jacinto Street"}', 'Legazpi City', 'Mariel Villanueva', '1ce03471-51a9-42d0-a25a-d791a1b9f27f'),
	(6, '81271431-1395-41dc-bd66-d2d833f4ad77', 'ORD-000006', 'pending_payment', 15, 'cash_on_pickup', 'pending', NULL, '2026-12-13 04:31:20.18564', 'pickup', 0, NULL, 'Legazpi City', 'Mariel Villanueva', '9bdcc547-59d9-4fdf-b34b-41b616c58891');


--
-- Data for Name: vendor_orders; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."vendor_orders" ("id", "order_id", "vendor_id", "status", "subtotal", "created_at") VALUES
	(2, 2, 3, 'completed', 90, '2026-12-13 04:19:37.521605'),
	(5, 5, 3, 'completed', 140, '2026-12-13 04:29:10.495652'),
	(6, 6, 3, 'completed', 15, '2026-12-13 04:31:20.18564'),
	(1, 1, 4, 'completed', 200, '2026-12-13 04:14:20.241536'),
	(4, 4, 4, 'completed', 330, '2026-12-13 04:28:32.730984'),
	(3, 3, 5, 'completed', 116, '2026-12-13 04:26:21.093048');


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
-- Data for Name: phone_otps; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO "public"."roles" ("id", "name") VALUES
	(1, 'consumer'),
	(2, 'vendor'),
	(3, 'admin')
ON CONFLICT ("id") DO NOTHING;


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
	('4a3c623e-f5e1-48d4-bfa5-17670efee37d', 'markets', 'market-images/1/1.jpg', NULL, '2026-12-05 07:33:25.381947+00', '2026-12-13 15:16:48.440813+00', '2026-12-05 07:33:25.381947+00', '{"eTag": "\"8b2c14a2d07af16b499e7693ef67fb66\"", "size": 912889, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.436Z", "contentLength": 912889, "httpStatusCode": 200}', 'ac93cd95-83c1-433a-a84a-d75822eaa0bd', NULL, '{}'),
	('ad002634-6926-4717-a4c0-d5c0d32046ef', 'categories', 'category-images/2/2.png', NULL, '2026-12-05 07:33:25.167759+00', '2026-12-13 15:16:48.230457+00', '2026-12-05 07:33:25.167759+00', '{"eTag": "\"116f09a5c936d1288bc7fbf7b06da536\"", "size": 184881, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.228Z", "contentLength": 184881, "httpStatusCode": 200}', '1f92adb1-d24c-44fe-b8cc-e5717d9ed265', NULL, '{}'),
	('841c3a8d-cd8b-4482-bf93-66bbfe468e33', 'categories', 'category-images/3/3.png', NULL, '2026-12-05 07:33:25.194874+00', '2026-12-13 15:16:48.257653+00', '2026-12-05 07:33:25.194874+00', '{"eTag": "\"394f08a4aa5546328ec1a5406a44247f\"", "size": 251107, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.255Z", "contentLength": 251107, "httpStatusCode": 200}', 'a85b047b-e957-42a4-9d52-31e2ecb7728c', NULL, '{}'),
	('84648d54-1f4f-4f29-82be-fbc3e8f46595', 'categories', 'category-images/5/5.png', NULL, '2026-12-05 07:33:25.21891+00', '2026-12-13 15:16:48.282951+00', '2026-12-05 07:33:25.21891+00', '{"eTag": "\"a9c8d6af987cab805764dcec5d4dc97c\"", "size": 197438, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.280Z", "contentLength": 197438, "httpStatusCode": 200}', 'f449131e-624d-42bc-9cce-75d04ba7ccde', NULL, '{}'),
	('d7322831-ae4d-477f-89e7-5e143ed86311', 'categories', 'category-images/6/6.png', NULL, '2026-12-05 07:33:25.24916+00', '2026-12-13 15:16:48.311553+00', '2026-12-05 07:33:25.24916+00', '{"eTag": "\"a6ef9f0263bbd5add42b224a8870764d\"", "size": 325441, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.309Z", "contentLength": 325441, "httpStatusCode": 200}', 'bad0400f-8c58-42b8-83f2-95334fd046e1', NULL, '{}'),
	('0bb2fe60-fe8a-4913-a706-6166e7acb824', 'categories', 'category-images/7/7.png', NULL, '2026-12-05 07:33:25.275405+00', '2026-12-13 15:16:48.338225+00', '2026-12-05 07:33:25.275405+00', '{"eTag": "\"546a5e9ac452dda99939f0b7e913b940\"", "size": 254139, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.336Z", "contentLength": 254139, "httpStatusCode": 200}', 'b6dff598-27db-4492-9b9c-c7f37af08c3a', NULL, '{}'),
	('bb4fd87d-28c5-463d-b47e-66c1fbb7445a', 'categories', 'category-images/8/8.png', NULL, '2026-12-05 07:33:25.299364+00', '2026-12-13 15:16:48.365731+00', '2026-12-05 07:33:25.299364+00', '{"eTag": "\"aff90d72c5ca4f760431f1da532c6ef6\"", "size": 291569, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.362Z", "contentLength": 291569, "httpStatusCode": 200}', '7fe732fe-1c60-4740-a49d-c227858f4573', NULL, '{}'),
	('f1633cf9-33b2-4fff-a308-4587f5d8350c', 'categories', 'category-images/9/9.png', NULL, '2026-12-05 07:33:25.326199+00', '2026-12-13 15:16:48.391521+00', '2026-12-05 07:33:25.326199+00', '{"eTag": "\"716694f803e636adb06188b6998b92cb\"", "size": 227330, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.389Z", "contentLength": 227330, "httpStatusCode": 200}', '70f8b3d5-2721-4246-a3eb-354be9da9b30', NULL, '{}'),
	('c632bef8-1a66-41e1-b2f1-50a7e608258d', 'country-flags', 'PH.png', NULL, '2026-12-05 07:33:01.393877+00', '2026-12-13 15:16:48.414039+00', '2026-12-05 07:33:01.393877+00', '{"eTag": "\"94abb7cb3557f8911b0b01a2df8401d5\"", "size": 465, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.412Z", "contentLength": 465, "httpStatusCode": 200}', '440c9681-3467-4141-a872-6134e251fb2b', NULL, '{}'),
	('86e1ab83-0a88-4a6e-9cdb-76d496cfcb05', 'markets', 'market-images/2/2.jpg', NULL, '2026-12-05 07:33:25.422954+00', '2026-12-13 15:16:48.479106+00', '2026-12-05 07:33:25.422954+00', '{"eTag": "\"b9b10feea9fa2b61fb70435f67cf4047\"", "size": 851334, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.475Z", "contentLength": 851334, "httpStatusCode": 200}', '86424b81-aa9d-4817-b2d8-7b500c5d9870', NULL, '{}'),
	('405c81ed-76d9-496d-8df9-9dc979ce14fa', 'markets', 'market-images/3/3.jpg', NULL, '2026-12-05 07:33:25.451285+00', '2026-12-13 15:16:48.507296+00', '2026-12-05 07:33:25.451285+00', '{"eTag": "\"b6189b65864969f0d30415dd62a446cb\"", "size": 145502, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.505Z", "contentLength": 145502, "httpStatusCode": 200}', '60f6c1bd-5d2e-415b-b0c0-35427cd8cbe8', NULL, '{}'),
	('04187b96-dab4-4e90-98bc-2965e0861cec', 'products', 'product-images/vendor-3/01c1acfd-ac67-4c0d-ab08-fe402ffd244b.jpg', NULL, '2026-12-06 16:29:45.254802+00', '2026-12-13 15:16:48.530778+00', '2026-12-06 16:29:45.254802+00', '{"eTag": "\"16fbb63c1a2e43f275b25811e2f70c16\"", "size": 64525, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.529Z", "contentLength": 64525, "httpStatusCode": 200}', '7e1d7d12-9630-4e97-aa11-17f8d0cd5e13', NULL, '{}'),
	('3f604fbd-e58f-4f4c-8d01-2a90e57eac68', 'products', 'product-images/vendor-3/5e47c0d9-9b63-422f-b8bd-80805329d122.jpg', NULL, '2026-12-06 16:34:15.614179+00', '2026-12-13 15:16:48.547082+00', '2026-12-06 16:34:15.614179+00', '{"eTag": "\"4078832ff8b7889dc629ed8d279086e7\"", "size": 69186, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.545Z", "contentLength": 69186, "httpStatusCode": 200}', '60671523-c15a-459b-afe1-7915814705e3', NULL, '{}'),
	('5e865fde-9e1a-4c1f-bbc8-6c74c49e7d6a', 'products', 'product-images/vendor-3/74e852ff-b31e-42f0-8afd-c0696b049c0f.jpg', NULL, '2026-12-06 16:31:29.527019+00', '2026-12-13 15:16:48.564195+00', '2026-12-06 16:31:29.527019+00', '{"eTag": "\"1346a24789cbc160693c6d5b40560b39\"", "size": 57165, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.562Z", "contentLength": 57165, "httpStatusCode": 200}', 'f9a5ba84-9ec6-4af4-9a8f-4f2f78c43245', NULL, '{}'),
	('f14dd554-a2d3-42c4-b918-1c5c95cf17f5', 'products', 'product-images/vendor-3/b89f089c-2936-488d-afff-9dd56b83f28c.jpg', NULL, '2026-12-06 16:34:57.15004+00', '2026-12-13 15:16:48.609798+00', '2026-12-06 16:34:57.15004+00', '{"eTag": "\"40bb093d2d1e71a3345d58d3073e84cf\"", "size": 62140, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.608Z", "contentLength": 62140, "httpStatusCode": 200}', '4a1665cf-011d-4f6d-a1a5-aff98f8984a8', NULL, '{}'),
	('cf1696ed-ee89-4849-85f7-b3b18604c88a', 'categories', 'category-images/1/1.png', NULL, '2026-12-05 07:33:25.126569+00', '2026-12-13 15:16:48.193961+00', '2026-12-05 07:33:25.126569+00', '{"eTag": "\"53f96aa88ddfb2e328bbae5f77a53135\"", "size": 217778, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.189Z", "contentLength": 217778, "httpStatusCode": 200}', '8b004eae-22ea-418e-8d08-97b39a67f9b8', NULL, '{}'),
	('20bb7696-53ba-45ba-a202-68a4cff41892', 'products', 'product-images/vendor-3/c6464a50-bd59-478d-8e70-142249f23b03.jpg', NULL, '2026-12-06 16:32:47.073273+00', '2026-12-13 15:16:48.626417+00', '2026-12-06 16:32:47.073273+00', '{"eTag": "\"6c9d91df49cafcb2dc84edd8bc670ba3\"", "size": 63324, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.624Z", "contentLength": 63324, "httpStatusCode": 200}', '483746ff-a109-4de0-be59-d8b172a9683b', NULL, '{}'),
	('5825cc38-ab20-4838-a38f-992106c593de', 'products', 'product-images/vendor-4/22052362-e3eb-45af-b9eb-bece4d1e8479.jpg', NULL, '2026-12-06 16:42:13.553976+00', '2026-12-13 15:16:48.680816+00', '2026-12-06 16:42:13.553976+00', '{"eTag": "\"f73834053d39f4135e15a8063663e1d5\"", "size": 65931, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.678Z", "contentLength": 65931, "httpStatusCode": 200}', 'a151136c-af63-4e62-8971-ea576ff321a5', NULL, '{}'),
	('91942458-c1d3-42e2-b9bd-65e6c590ff45', 'products', 'product-images/vendor-4/3986a440-5997-4fd4-86c7-c87e7f7c8142.jpg', NULL, '2026-12-06 16:40:23.333191+00', '2026-12-13 15:16:48.772648+00', '2026-12-06 16:40:23.333191+00', '{"eTag": "\"f5ca1b17527eaf63cb22647114f0bf9a\"", "size": 59132, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.765Z", "contentLength": 59132, "httpStatusCode": 200}', '4ea26189-7098-4fde-a6d3-7127f19d7c34', NULL, '{}'),
	('40b5e558-8e5a-4411-95ab-67ce296409b8', 'products', 'product-images/vendor-4/40521ab6-27f6-491a-9ea1-acd04e6b7009.jpg', NULL, '2026-12-06 16:37:56.796406+00', '2026-12-13 15:16:48.825214+00', '2026-12-06 16:37:56.796406+00', '{"eTag": "\"c43437005ed65ae947fd5b65afb4fe4c\"", "size": 66371, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.823Z", "contentLength": 66371, "httpStatusCode": 200}', 'e9f65579-db21-4435-800c-c89bdbc84f2f', NULL, '{}'),
	('5637d287-c1f9-430a-8dd1-f2018dab4961', 'products', 'product-images/vendor-4/46347938-1796-4d84-bf3e-bab9c6df0f10.jpg', NULL, '2026-12-06 16:38:49.498773+00', '2026-12-13 15:16:48.84439+00', '2026-12-06 16:38:49.498773+00', '{"eTag": "\"68b54ac50236955d49e6b985c8a3d4f5\"", "size": 71902, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.842Z", "contentLength": 71902, "httpStatusCode": 200}', '507193dc-48c2-44b0-b658-b5d9b9f3c34d', NULL, '{}'),
	('621c303b-eeab-490c-b84d-e1e79ea1797a', 'products', 'product-images/vendor-4/7cab309e-b1f9-4121-9bc4-9c8be54f00c8.jpg', NULL, '2026-12-06 16:41:16.39793+00', '2026-12-13 15:16:48.86417+00', '2026-12-06 16:41:16.39793+00', '{"eTag": "\"1eade3872114bf9cbc587d7c30301789\"", "size": 70917, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.862Z", "contentLength": 70917, "httpStatusCode": 200}', '2b26de13-2d90-4a48-9f82-83a073126856', NULL, '{}'),
	('4085afb4-34d2-4d51-b0dd-d2e36be5351a', 'products', 'product-images/vendor-4/b3a3dacc-dde5-4b75-9e0f-4734211cf61c.jpg', NULL, '2026-12-06 16:39:40.047695+00', '2026-12-13 15:16:48.892491+00', '2026-12-06 16:39:40.047695+00', '{"eTag": "\"e5edaf50604600e7ada8f77e184f99c1\"", "size": 54890, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.889Z", "contentLength": 54890, "httpStatusCode": 200}', '0063325a-996c-4bde-b46b-2a4c6a05dbc5', NULL, '{}'),
	('1b179075-06e5-4874-9454-97c7e5525903', 'products', 'product-images/vendor-5/06f2a611-c0d2-4f43-b937-1b54c92059e0.jpg', NULL, '2026-12-06 16:48:22.930122+00', '2026-12-13 15:16:48.907937+00', '2026-12-06 16:48:22.930122+00', '{"eTag": "\"5b3e05001e5f56abeab2664f7f0f6358\"", "size": 30347, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.906Z", "contentLength": 30347, "httpStatusCode": 200}', '0f26b975-9739-410c-a433-1e79f23ba145', NULL, '{}'),
	('63e11a7a-9be6-4b35-a26f-e53e67c09ff8', 'products', 'product-images/vendor-5/0d7b86de-7563-4fba-b82e-c719ac940fd2.jpg', NULL, '2026-12-06 16:47:37.547531+00', '2026-12-13 15:16:48.920886+00', '2026-12-06 16:47:37.547531+00', '{"eTag": "\"062b3917f36e4b61546f2adb4f052cbd\"", "size": 32902, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.919Z", "contentLength": 32902, "httpStatusCode": 200}', '4a8f30a5-28b9-4bde-bd0d-b92b31e57392', NULL, '{}'),
	('4b097101-0410-4858-9ce1-a1028e99554e', 'products', 'product-images/vendor-5/551e94df-8e6f-48b8-94c1-abdc273cd2cc.jpg', NULL, '2026-12-06 16:50:05.6426+00', '2026-12-13 15:16:48.936515+00', '2026-12-06 16:50:05.6426+00', '{"eTag": "\"6ac5beec152284c6dbea283e20ebaf03\"", "size": 55568, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.935Z", "contentLength": 55568, "httpStatusCode": 200}', '7f078d36-b0d1-41a2-9e18-d091d7a3099c', NULL, '{}'),
	('1077e564-808b-4673-8547-202b2ab927b6', 'products', 'product-images/vendor-5/71233b9d-b524-4103-ac35-7751d6ed38d0.jpg', NULL, '2026-12-06 16:49:18.119834+00', '2026-12-13 15:16:48.951012+00', '2026-12-06 16:49:18.119834+00', '{"eTag": "\"2abb68f192a21995d2a74a19fdc7ff20\"", "size": 61564, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.949Z", "contentLength": 61564, "httpStatusCode": 200}', 'ce5d109c-3885-4336-90c1-8d82945940f7', NULL, '{}'),
	('6034f6b7-0310-4acb-9e2e-959ace383d13', 'products', 'product-images/vendor-5/7c90e00e-5060-4391-a4a4-b89ffe4b5330.jpg', NULL, '2026-12-06 16:46:32.935103+00', '2026-12-13 15:16:48.966019+00', '2026-12-06 16:46:32.935103+00', '{"eTag": "\"736ccd608a35588f09447ae2f76f72a8\"", "size": 52677, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.964Z", "contentLength": 52677, "httpStatusCode": 200}', 'b0b50d5f-f148-432f-8f96-72f50e3c0c8d', NULL, '{}'),
	('1951e369-646c-4261-8ad4-5ece4a1cf775', 'products', 'product-images/vendor-5/cdb167bd-691f-4fe3-bd1a-8ce54bdd30e1.jpg', NULL, '2026-12-06 16:45:49.46116+00', '2026-12-13 15:16:48.98586+00', '2026-12-06 16:45:49.46116+00', '{"eTag": "\"4b79e788fdf141f4d8e81b8b90706ffd\"", "size": 55256, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-13T15:16:48.984Z", "contentLength": 55256, "httpStatusCode": 200}', '99cff59f-8009-4a67-9469-3bc87ce63cb2', NULL, '{}'),
	('75a6c307-487f-4c55-a417-d28eeb8ffbfc', 'products', 'product-images/vendor-3/dc7cd8f4-5bd5-46b7-b06c-e1c33a8673fe.jpg', NULL, '2026-12-14 07:20:31.520774+00', '2026-12-14 07:20:31.520774+00', '2026-12-14 07:20:31.520774+00', '{"eTag": "\"b08aef17e5c7c4abe8960ac91da27213\"", "size": 92176, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-14T07:20:31.516Z", "contentLength": 92176, "httpStatusCode": 200}', 'b4f5a005-e28b-4112-84ff-439ab69b07c3', NULL, '{}'),
	('be8ac617-046c-4546-bd01-ffeac8996cbb', 'users', 'profile-images/e4beb2b3-d335-4f02-bd4b-76fcf3e6539c/1797240912403.jpeg', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', '2026-12-14 09:35:12.830192+00', '2026-12-14 09:35:12.830192+00', '2026-12-14 09:35:12.830192+00', '{"eTag": "\"d5a91c22136cc6fa6b07dc3112d60af3\"", "size": 38563, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-14T09:35:12.827Z", "contentLength": 38563, "httpStatusCode": 200}', 'aa133a6c-80a1-46e8-a190-41a71635c501', 'e4beb2b3-d335-4f02-bd4b-76fcf3e6539c', '{}'),
	('f3f8d147-26f4-45ee-9a2d-9fdd54ff7f73', 'users', 'profile-images/910c080c-64de-42dd-a109-69eb70b72b3b/1797241013370.jpeg', '910c080c-64de-42dd-a109-69eb70b72b3b', '2026-12-14 09:36:53.725328+00', '2026-12-14 09:36:53.725328+00', '2026-12-14 09:36:53.725328+00', '{"eTag": "\"ca8ab2fbf462f0dd352cb90a71043b28\"", "size": 35825, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-14T09:36:53.721Z", "contentLength": 35825, "httpStatusCode": 200}', '82454ad0-450c-4133-adab-6ca8886961fb', '910c080c-64de-42dd-a109-69eb70b72b3b', '{}'),
	('c2c97411-11b7-4475-a31f-d788a8c9990d', 'users', 'profile-images/70089765-9427-42a1-9375-af773c4c7594/1797241273121.jpeg', '70089765-9427-42a1-9375-af773c4c7594', '2026-12-14 09:41:13.546841+00', '2026-12-14 09:41:13.546841+00', '2026-12-14 09:41:13.546841+00', '{"eTag": "\"825d3bbf3233648d88a104d325b13908\"", "size": 48511, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-14T09:41:13.543Z", "contentLength": 48511, "httpStatusCode": 200}', '67fa9e0a-205f-4b9a-b8fe-7ad8ae536f78', '70089765-9427-42a1-9375-af773c4c7594', '{}'),
	('85acacd1-2509-4bf9-8a81-da507c3533c5', 'users', 'profile-images/ac5303f8-82f4-45bb-91cf-9ecfaa950ffc/1797241423899.jpeg', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', '2026-12-14 09:43:44.254386+00', '2026-12-14 09:43:44.254386+00', '2026-12-14 09:43:44.254386+00', '{"eTag": "\"2a6ba3ff2ef90d6c283c672168db5c51\"", "size": 40614, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-14T09:43:44.251Z", "contentLength": 40614, "httpStatusCode": 200}', '18d59807-1916-4a3e-acb7-c3a5aa6c4b18', 'ac5303f8-82f4-45bb-91cf-9ecfaa950ffc', '{}'),
	('4d5335b8-2b95-4ec1-be17-2b16015bc4e0', 'users', 'profile-images/76dbbdd6-cae3-446e-8755-d96a7df4a507/1797241470769.jpeg', '76dbbdd6-cae3-446e-8755-d96a7df4a507', '2026-12-14 09:44:31.159896+00', '2026-12-14 09:44:31.159896+00', '2026-12-14 09:44:31.159896+00', '{"eTag": "\"8512ee4c27ca1f5bd00d31a7d15494a7\"", "size": 41091, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-14T09:44:31.157Z", "contentLength": 41091, "httpStatusCode": 200}', '2abea02f-d28d-4121-9bc5-5f751b21b762', '76dbbdd6-cae3-446e-8755-d96a7df4a507', '{}'),
	('2365b019-329a-4f6b-8edd-a924a2304e5f', 'users', 'profile-images/81271431-1395-41dc-bd66-d2d833f4ad77/1797241534399.jpeg', '81271431-1395-41dc-bd66-d2d833f4ad77', '2026-12-14 09:45:34.848551+00', '2026-12-14 09:45:34.848551+00', '2026-12-14 09:45:34.848551+00', '{"eTag": "\"af3b7f9928bafed0d5957ee5aa0d9bf3\"", "size": 39221, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-14T09:45:34.845Z", "contentLength": 39221, "httpStatusCode": 200}', 'fd00d23d-f89f-4c7f-abe4-7f8d76afcecf', '81271431-1395-41dc-bd66-d2d833f4ad77', '{}');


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

SELECT pg_catalog.setval('"auth"."refresh_tokens_id_seq"', 563, true);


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
-- Name: phone_otps_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."phone_otps_id_seq"', 5, true);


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
-- Name: hooks_id_seq; Type: SEQUENCE SET; Schema: supabase_functions; Owner: -
--

SELECT pg_catalog.setval('"supabase_functions"."hooks_id_seq"', 1, false);


--
-- PostgreSQL database dump complete
--

RESET ALL;
