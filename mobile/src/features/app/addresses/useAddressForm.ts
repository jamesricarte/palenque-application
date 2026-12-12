import * as Crypto from "expo-crypto";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";

import { supabase } from "@/src/config/supabaseClient";
import { googleMapsConfigured } from "@/src/config/googleMaps";
import {
  DefaultAddressConflictError,
  saveConsumerAddress,
} from "@/src/services/addresses";
import {
  AddressLocationError,
  resolveAddressLocation,
  reverseAddressLocation,
  searchAddressLocations,
} from "@/src/features/app/addresses/locationApi";
import type {
  AddressCoordinate,
  AddressFormFields,
  AddressTypeOption,
  LocationSuggestion,
  ResolvedAddress,
} from "@/src/features/app/addresses/formTypes";
import { formatAddress } from "@/src/features/app/checkout/address";
import { useAuth } from "@/src/hooks/useAuth";

const emptyFields: AddressFormFields = {
  street_address: "",
  barangay: "",
  city: "",
  province: "",
  postal_code: "",
};

const readCoordinate = (value: unknown): AddressCoordinate | null => {
  if (!value || typeof value !== "object") return null;

  const coordinate = value as AddressCoordinate;

  return Number.isFinite(coordinate.latitude) &&
    Math.abs(coordinate.latitude) <= 90 &&
    Number.isFinite(coordinate.longitude) &&
    Math.abs(coordinate.longitude) <= 180
    ? { latitude: coordinate.latitude, longitude: coordinate.longitude }
    : null;
};

const normalizedFields = (fields: AddressFormFields) => ({
  street_address: fields.street_address.trim(),
  barangay: fields.barangay.trim(),
  city: fields.city.trim(),
  province: fields.province.trim(),
  postal_code: fields.postal_code.trim(),
});

export const useAddressForm = (addressId?: number) => {
  const auth = useAuth();
  const userId = auth.session?.user.id;
  const editing = addressId !== undefined;

  const [fields, setFields] = useState(emptyFields);
  const [types, setTypes] = useState<AddressTypeOption[]>([]);
  const [typeId, setTypeId] = useState<number | null>(null);
  const [isDefault, setIsDefault] = useState(false);
  const [defaultConfirmation, setDefaultConfirmation] = useState<{
    id: number;
    label: string;
  } | null>(null);
  const [coordinate, setCoordinate] = useState<AddressCoordinate | null>(null);
  const [resolved, setResolved] = useState(false);
  const [formattedLocation, setFormattedLocation] = useState("");
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [searching, setSearching] = useState(false);
  const [lookupUnavailable, setLookupUnavailable] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [original, setOriginal] = useState("");

  const activeUser = useRef(userId);
  const mounted = useRef(false);
  const locationVersion = useRef(0);
  const searchVersion = useRef(0);
  const saveLock = useRef(false);
  const gpsLock = useRef(false);
  const gpsRequest = useRef<number | null>(null);
  const sessionToken = useRef<string | null>(null);

  activeUser.current = userId;

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
      locationVersion.current += 1;
      searchVersion.current += 1;
    };
  }, []);

  useEffect(() => {
    let active = true;

    locationVersion.current += 1;
    searchVersion.current += 1;
    setFields(emptyFields);
    setCoordinate(null);
    setResolved(false);
    setFormattedLocation("");
    setOriginal("");
    setQuery("");
    setSuggestions([]);
    setTypeId(null);
    setIsDefault(false);
    setDefaultConfirmation(null);
    setLocating(false);
    setResolving(false);
    setLookupUnavailable(false);
    setError("");
    setSearchError("");
    setLoadError("");
    setLoading(true);

    if (auth.isLoading) return;
    if (
      !userId ||
      (editing && (!Number.isSafeInteger(addressId) || addressId! <= 0))
    ) {
      setLoadError(
        userId
          ? "This address could not be found."
          : "Sign in to manage your addresses.",
      );
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const typeResult = await supabase
          .from("address_types")
          .select("id, code, display_name")
          .in("applicable_to", ["user", "both"])
          .order("id");

        if (typeResult.error || !typeResult.data?.length) throw new Error();

        let address = null;

        if (editing) {
          const result = await supabase
            .from("addresses")
            .select(
              "id, street_address, barangay, city, province, postal_code, coordinates, address_type_id, is_default",
            )
            .eq("id", addressId!)
            .eq("owner_id", userId)
            .eq("owner_type", "user")
            .maybeSingle();

          if (result.error || !result.data) throw new Error();
          address = result.data;
        }

        if (!active) return;

        const options = typeResult.data as AddressTypeOption[];

        setTypes(options);

        if (address) {
          const nextFields = {
            street_address: address.street_address,
            barangay: address.barangay,
            city: address.city,
            province: address.province,
            postal_code: address.postal_code ?? "",
          };
          const nextCoordinate = readCoordinate(address.coordinates);

          setFields(nextFields);
          setCoordinate(nextCoordinate);
          setIsDefault(address.is_default);
          setResolved(true);
          setFormattedLocation(formatAddress(nextFields));
          setTypeId(
            options.some((option) => option.id === address.address_type_id)
              ? address.address_type_id
              : null,
          );
          setOriginal(
            JSON.stringify({
              fields: normalizedFields(nextFields),
              coordinate: nextCoordinate,
              typeId: address.address_type_id,
              isDefault: address.is_default,
            }),
          );
        } else {
          setTypeId(
            options.find((option) => option.code === "home")?.id ??
              options[0].id,
          );
        }
      } catch {
        if (active)
          setLoadError(
            editing
              ? "This address could not be loaded. Try again."
              : "Address options could not be loaded. Try again.",
          );
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [userId, auth.isLoading, addressId, editing, attempt]);

  useEffect(() => {
    const version = ++searchVersion.current;
    const input = query.trim();

    setSuggestions([]);
    setSearchError("");
    setSearching(false);

    if (!userId || input.length < 3 || loading || saving) return;

    setSearching(true);

    const timer = setTimeout(async () => {
      try {
        sessionToken.current ??= Crypto.randomUUID();

        const result = await searchAddressLocations(
          input,
          sessionToken.current,
        );

        if (
          !mounted.current ||
          activeUser.current !== userId ||
          searchVersion.current !== version
        )
          return;

        setLookupUnavailable(false);
        setSuggestions(result.suggestions);
        if (!result.suggestions.length)
          setSearchError(
            "No addresses found. Try a nearby street or landmark.",
          );
      } catch (error) {
        if (
          mounted.current &&
          activeUser.current === userId &&
          searchVersion.current === version
        ) {
          setLookupUnavailable(
            error instanceof AddressLocationError && error.unavailable,
          );
          setSearchError(
            error instanceof Error
              ? error.message
              : "Address search is unavailable. Try again.",
          );
        }
      } finally {
        if (mounted.current && searchVersion.current === version)
          setSearching(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [query, userId, loading, saving, searchAttempt]);

  const currentPayload = JSON.stringify({
    fields: normalizedFields(fields),
    coordinate,
    typeId,
    isDefault,
  });
  const hasChanges = !editing || currentPayload !== original;
  const canSave = Boolean(
    userId &&
    !loading &&
    !loadError &&
    !saving &&
    !resolving &&
    !locating &&
    typeId &&
    types.some((option) => option.id === typeId) &&
    fields.street_address.trim() &&
    fields.barangay.trim() &&
    fields.city.trim() &&
    fields.province.trim() &&
    resolved &&
    (editing || coordinate) &&
    hasChanges,
  );

  const applyLocation = (result: ResolvedAddress) => {
    const nextCoordinate = readCoordinate(result.location);

    if (!nextCoordinate)
      throw new Error(
        "This location could not be selected. Try another place.",
      );

    setCoordinate(nextCoordinate);
    setFields({
      street_address: result.address.street_address ?? "",
      barangay: result.address.barangay ?? "",
      city: result.address.city ?? "",
      province: result.address.province ?? "",
      postal_code: result.address.postal_code ?? "",
    });
    setFormattedLocation(result.formattedAddress);
    setResolved(true);
    setLookupUnavailable(false);
  };

  const selectLocation = async (
    lookup: () => Promise<ResolvedAddress>,
    nextCoordinate?: AddressCoordinate,
  ) => {
    if (!userId || saveLock.current) return;

    const version = ++locationVersion.current;

    gpsRequest.current = null;
    gpsLock.current = false;
    setLocating(false);
    searchVersion.current += 1;
    setSuggestions([]);
    setQuery("");
    setSearchError("");
    setError("");
    setResolving(true);
    setResolved(false);
    if (nextCoordinate) setCoordinate(nextCoordinate);
    Keyboard.dismiss();

    try {
      const result = await lookup();

      if (
        !mounted.current ||
        activeUser.current !== userId ||
        version !== locationVersion.current
      )
        return;

      applyLocation(result);
      sessionToken.current = null;
    } catch (error) {
      if (
        mounted.current &&
        activeUser.current === userId &&
        version === locationVersion.current
      ) {
        setLookupUnavailable(
          error instanceof AddressLocationError && error.unavailable,
        );
        setError(
          error instanceof Error
            ? error.message
            : "This location could not be selected. Please try again.",
        );
      }
    } finally {
      if (mounted.current && version === locationVersion.current)
        setResolving(false);
    }
  };

  const useCurrentLocation = async () => {
    if (!userId || gpsLock.current || saveLock.current) return;

    const version = ++locationVersion.current;

    gpsLock.current = true;
    gpsRequest.current = version;
    setLocating(true);
    setError("");

    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (
        !mounted.current ||
        activeUser.current !== userId ||
        version !== locationVersion.current
      )
        return;
      if (!permission.granted)
        throw new Error("Allow location access, or search for your address.");

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      if (
        !mounted.current ||
        activeUser.current !== userId ||
        version !== locationVersion.current
      )
        return;

      const point = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };

      await selectLocation(() => reverseAddressLocation(point), point);
    } catch (error) {
      if (
        mounted.current &&
        activeUser.current === userId &&
        version === locationVersion.current
      )
        setError(
          error instanceof Error
            ? error.message
            : "Your location could not be found. Search for your address instead.",
        );
    } finally {
      if (gpsRequest.current === version) {
        gpsRequest.current = null;
        gpsLock.current = false;
        if (mounted.current && activeUser.current === userId)
          setLocating(false);
      }
    }
  };

  const handleBack = () => {
    if (saveLock.current) return;
    if (router.canGoBack()) router.back();
    else router.replace("/(app)/addresses");
  };

  const save = async (confirmedDefaultAddressId?: number) => {
    if (!canSave || !userId || !typeId || saveLock.current) return;

    saveLock.current = true;
    setSaving(true);
    setError("");

    try {
      await saveConsumerAddress({
        addressId: editing ? addressId : undefined,
        fields: normalizedFields(fields),
        coordinate,
        typeId,
        isDefault,
        confirmedDefaultAddressId,
      });

      if (!mounted.current || activeUser.current !== userId) return;

      setDefaultConfirmation(null);
      if (router.canGoBack()) router.back();
      else router.replace("/(app)/addresses");
    } catch (error) {
      if (mounted.current && activeUser.current === userId) {
        if (error instanceof DefaultAddressConflictError) {
          setDefaultConfirmation({
            id: error.defaultAddress.id,
            label: formatAddress(error.defaultAddress),
          });
        } else {
          setError("This address could not be saved. Please try again.");
        }
      }
    } finally {
      saveLock.current = false;
      if (mounted.current && activeUser.current === userId) setSaving(false);
    }
  };

  return {
    editing,
    fields,
    types,
    typeId,
    isDefault,
    defaultConfirmation,
    coordinate,
    formattedLocation,
    query,
    suggestions,
    loading,
    loadError,
    error,
    searchError,
    searching,
    resolving,
    locating,
    saving,
    canSave,
    mapAvailable: googleMapsConfigured && !lookupUnavailable,
    handleBack,
    save: () => save(),
    confirmDefault: () => {
      if (defaultConfirmation) return save(defaultConfirmation.id);
    },
    cancelDefault: () => {
      if (!saveLock.current) {
        setDefaultConfirmation(null);
        setError("");
      }
    },
    useCurrentLocation,
    setField: (field: keyof AddressFormFields, value: string) => {
      if (saveLock.current) return;
      setFields((previous) => ({ ...previous, [field]: value }));
      setError("");
    },
    setTypeId: (value: number) => {
      if (!saveLock.current) setTypeId(value);
    },
    setIsDefault: (value: boolean) => {
      if (!saveLock.current && !defaultConfirmation) setIsDefault(value);
    },
    setQuery: (value: string) => {
      if (saveLock.current) return;
      locationVersion.current += 1;
      gpsRequest.current = null;
      gpsLock.current = false;
      setLocating(false);
      setResolving(false);
      setQuery(value);
    },
    submitSearch: () => {
      Keyboard.dismiss();
      setSearchAttempt((value) => value + 1);
    },
    chooseSuggestion: (suggestion: LocationSuggestion) => {
      void selectLocation(() => resolveAddressLocation(suggestion.placeId));
    },
    selectCoordinate: (point: AddressCoordinate) => {
      void selectLocation(() => reverseAddressLocation(point), point);
    },
    retry: () => setAttempt((value) => value + 1),
  };
};
