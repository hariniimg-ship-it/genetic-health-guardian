const API = "http://127.0.0.1:8000";

type RequestOptions = {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
};

async function request<T = any>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const token = localStorage.getItem("token");

  const headers: Record<string, string> = {
    ...(options.headers || {}),
  };

  if (
    options.body !== undefined &&
    !(options.body instanceof FormData)
  ) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API}${path}`, {
    method: options.method || "GET",
    headers,
    body:
      options.body === undefined
        ? undefined
        : options.body instanceof FormData
        ? options.body
        : JSON.stringify(options.body),
  });

  let data: any = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.detail ||
      data?.message ||
      `Request failed with status ${response.status}`;

    throw new Error(
      Array.isArray(message)
        ? message
            .map((item: any) => item?.msg || String(item))
            .join(", ")
        : String(message)
    );
  }

  return data as T;
}

/* AUTH */

export async function login(payload: {
  email: string;
  password: string;
}) {
  const data = await request("/auth/login", {
    method: "POST",
    body: payload,
  });

  if (data?.access_token) {
    localStorage.setItem("token", data.access_token);
  }

  if (data?.role) {
    localStorage.setItem("role", data.role);
  }

  return data;
}

export async function register(payload: {
  email: string;
  password: string;
  full_name: string;
  role: string;
  license_number?: string | null;
  specialization?: string | null;
}) {
  const data = await request("/auth/register", {
    method: "POST",
    body: payload,
  });

  if (data?.access_token) {
    localStorage.setItem("token", data.access_token);
  }

  if (data?.role) {
    localStorage.setItem("role", data.role);
  }

  return data;
}

/* PROFILE */

export async function profile() {
  return request("/profile");
}

export async function saveProfile(payload: any) {
  return request("/profile", {
    method: "PUT",
    body: payload,
  });
}

/* PREDICTION */

export async function predict(payload: any) {
  return request("/predict", {
    method: "POST",
    body: payload,
  });
}

/* WHAT IF */

export async function whatIf(payload: {
  current: any;
  changes: any;
}) {
  return request("/what-if", {
    method: "POST",
    body: payload,
  });
}

/* HISTORY */

export async function history() {
  return request("/history");
}

/* DOCTORS */

export async function doctors() {
  return request("/doctors");
}

/* MEDICAL RECORDS */

export async function uploadMedicalRecord(file: File) {
  const formData = new FormData();

  formData.append("file", file);

  return request("/medical-records/upload", {
    method: "POST",
    body: formData,
  });
}

export async function medicalRecords() {
  return request("/medical-records");
}

/* TRACKING */

export async function tracking() {
  return request("/tracking");
}

export async function saveTracking(payload: any) {
  return request("/tracking", {
    method: "POST",
    body: payload,
  });
}

/* CARE SEARCH */
export async function searchCare(
  location: string,
  specialty: string
) {
  const params = new URLSearchParams();

  params.set("location", location);
  params.set("care_type", specialty);

  return request(
    `/care/search?${params.toString()}`
  );
}

/* GENERIC API */

export async function api(
  path: string,
  options: RequestOptions = {}
) {
  return request(path, options);
}