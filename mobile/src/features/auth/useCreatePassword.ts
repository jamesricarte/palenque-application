import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useRef, useState } from "react";

import { handleFormChange } from "@/src/utils/formHandler";
import { supabase } from "@/src/config/supabaseClient";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export const useCreatePassword = () => {
    const { phone } = useLocalSearchParams<{ phone?: string }>();

    const minLength = 6;

    const pendingRegistration = useRef<string | null>(null);
    const submitting = useRef(false);

    const [formData, setFormData] = useState({
        password: "",
        confirmPassword: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const setPassword = (value: string) =>
        handleFormChange(setFormData, "password", value);
    const setConfirmPassword = (value: string) =>
        handleFormChange(setFormData, "confirmPassword", value);

    const requirements = useMemo(() => {
        const password = formData.password;

        return {
            minLength: password.length >= minLength,
            passwordsMatch: !!password && password === formData.confirmPassword,
        };
    }, [formData.password, formData.confirmPassword, minLength]);

    const isComplete = useMemo(() => {
        return requirements.minLength && requirements.passwordsMatch;
    }, [requirements]);

    const validate = () => {
        if (!phone || !/^\+[1-9]\d{7,14}$/.test(phone)) {
            return "Please verify your phone number before creating a password.";
        }

        if (!formData.password || !formData.confirmPassword) {
            return "Password fields should not be empty.";
        }
        if (!requirements.minLength) {
            return `Password must be at least ${minLength} characters.`;
        }
        if (!requirements.passwordsMatch) {
            return "Passwords do not match.";
        }
        return "";
    };

    const toggleShowPassword = () => setShowPassword((previous) => !previous);
    const toggleShowConfirmPassword = () =>
        setShowConfirmPassword((previous) => !previous);

    const handleConfirm = async () => {
        if (submitting.current) return;
        if (error) setError("");

        const message = validate();

        if (message) {
            setError(message);
            return;
        }

        try {
            submitting.current = true;
            setLoading(true);

            const email = `${phone}@palenque.dev`;
            const credentials = { email, password: formData.password };
            let result =
                pendingRegistration.current === email
                    ? await supabase.auth.signInWithPassword(credentials)
                    : await supabase.auth.signUp(credentials);

            if (
                pendingRegistration.current !== email &&
                result.error &&
                ["user_already_exists", "email_exists"].includes(
                    result.error.code ?? "",
                )
            ) {
                result = await supabase.auth.signInWithPassword(credentials);
            }

            if (result.error) throw result.error;

            const { user, session } = result.data;

            if (
                !session ||
                !user ||
                session.user.id !== user.id ||
                user.email !== email
            ) {
                throw new Error(
                    "We could not sign you in after registration. Please contact support before trying again.",
                );
            }

            pendingRegistration.current = email;

            const id = user.id;
            const { data: profile, error: profileError } = await supabase
                .from("users")
                .select("user_id, phone, first_name, last_name")
                .eq("user_id", id)
                .maybeSingle();

            if (profileError) throw profileError;

            if (
                profile &&
                (profile.phone !== phone ||
                    (profile.first_name && profile.last_name))
            ) {
                throw new Error(
                    "This phone number is already registered. Please log in to your account.",
                );
            }

            if (!profile) {
                const { error: insertError } = await supabase.from("users")
                    .insert({ user_id: id, status: "active", phone });

                if (insertError) {
                    console.error("Error inserting new user:", insertError);
                    throw insertError;
                }
            }

            router.replace({
                pathname: "/(auth)/complete-profile",
                params: { id },
            });
        } catch (error: unknown) {
            const message = getErrorMessage(error);

            setError(message);
            console.error(message);
        } finally {
            submitting.current = false;
            setLoading(false);
        }
    };

    return {
        // fields
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        setPassword,
        setConfirmPassword,

        // visibility toggles
        showPassword,
        showConfirmPassword,
        toggleShowPassword,
        toggleShowConfirmPassword,

        // ui state
        loading,
        error,
        setError,

        // computed
        isComplete,
        requirements,

        // actions
        handleConfirm,
    };
};
