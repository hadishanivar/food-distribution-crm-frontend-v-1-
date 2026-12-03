export interface DevicePosition {
  lat: number;
  lng: number;
  accuracy: number;
}

export const deviceLocation = () =>
  new Promise<DevicePosition>((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: Math.round(position.coords.accuracy),
        }),
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? "دسترسی به موقعیت مکانی رد شد. از تنظیمات مرورگر اجازه دهید."
            : error.code === error.TIMEOUT
              ? "دریافت موقعیت GPS زمان‌بر شد؛ دوباره تلاش کنید."
              : "موقعیت دستگاه در دسترس نیست.";
        reject(new Error(message));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 20000 },
    );
  });

export const reverseGeocode = async (lat: number, lng: number) => {
  const response = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
  if (!response.ok) throw new Error("دریافت آدرس از نقشه ناموفق بود.");
  return (await response.json()) as { address: string; city?: string };
};
