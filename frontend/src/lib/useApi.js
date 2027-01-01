"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

// Loads data from the API when the page opens:  const { data, error } = useApi("/public/cabana");
// data is null until the answer arrives.
export function useApi(path) {
    const [state, setState] = useState({ data: null, error: null });

    useEffect(() => {
        let cancelled = false;
        api(path)
            .then((data) => !cancelled && setState({ data, error: null }))
            .catch((error) => !cancelled && setState({ data: null, error }));
        return () => {
            cancelled = true;
        };
    }, [path]);

    return state;
}