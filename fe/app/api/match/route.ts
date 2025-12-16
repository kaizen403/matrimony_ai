const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8000";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  try {
    // Forward the request to the TypeScript backend
    const backendUrl = new URL("/match", BACKEND_URL);
    
    // Copy all search params to the backend request
    searchParams.forEach((value, key) => {
      backendUrl.searchParams.set(key, value);
    });

    const response = await fetch(backendUrl.toString(), {
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const error = await response.json();
      return Response.json({ error: error.error || "Backend error" }, { status: response.status });
    }

    const data = await response.json();
    return Response.json(data);
  } catch (error) {
    console.error("Failed to connect to backend:", error);
    return Response.json({ error: "Failed to connect to backend service" }, { status: 503 });
  }
}
