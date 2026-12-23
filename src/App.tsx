import { useEffect, useRef, useState } from "react";
import { ru } from "date-fns/locale";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Fuel,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { TimePicker } from "@/components/time-picker";
import {
  formatDateWithoutYear,
  isValidTimeMask,
  isoToLocalDate,
  localDateToIso,
  maskPhone,
} from "@/lib/masks";
import {
  BULK_PRICE_PER_LITER,
  BULK_PRICE_THRESHOLD,
  getPricePerLiter,
  STANDARD_PRICE_PER_LITER,
} from "@/lib/pricing";

const FUEL_NAME = "95 бензин";
const VOLUME_PRESETS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300];

interface TelegramWebApp {
  initData?: string;
  isVersionAtLeast?(version: string): boolean;
  ready(): void;
  expand(): void;
  setHeaderColor?(color: string): void;
  setBackgroundColor?(color: string): void;
  showAlert?(message: string): void;
  MainButton?: {
    color: string;
    textColor: string;
    show(): void;
    hide(): void;
    setText(text: string): void;
    onClick(handler: () => void): void;
    offClick?(handler: () => void): void;
    enable?(): void;
    disable?(): void;
    showProgress?(): void;
    hideProgress?(): void;
  };
  HapticFeedback?: {
    notificationOccurred(type: "error" | "success" | "warning"): void;
    selectionChanged(): void;
    impactOccurred(style: "light" | "medium" | "heavy"): void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

function getLocalDateValue(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getLocalTimeValue(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatPrice(value: number) {
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(value)} ₴`;
}

export default function App() {
  const [liters, setLiters] = useState(20);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [deliveryTime, setDeliveryTime] = useState("");
  const [comment, setComment] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const addressRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLButtonElement>(null);
  const submitOrderRef = useRef<() => void>(() => undefined);
  const isSubmittingRef = useRef(false);
  const telegram = window.Telegram?.WebApp;
  const telegramHaptics =
    telegram?.initData && telegram.isVersionAtLeast?.("6.1")
      ? telegram.HapticFeedback
      : undefined;
  const pricePerLiter = getPricePerLiter(liters);
  const total = liters * pricePerLiter;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selectedDeliveryDate = isoToLocalDate(deliveryDate);
  const minimumDeliveryTime =
    deliveryDate === getLocalDateValue() ? getLocalTimeValue() : undefined;

  useEffect(() => {
    if (!telegram) return;

    telegram.ready();
    telegram.expand();
    if (telegram.isVersionAtLeast?.("6.1")) {
      telegram.setHeaderColor?.("#10090b");
      telegram.setBackgroundColor?.("#10090b");
    }
    document.body.classList.toggle("telegram-active", Boolean(telegram.initData));

    const mainButton = telegram.MainButton;
    const handleMainButtonClick = () => submitOrderRef.current();
    if (mainButton) {
      mainButton.color = "#a51d40";
      mainButton.textColor = "#ffffff";
      mainButton.onClick(handleMainButtonClick);
    }

    return () => {
      mainButton?.offClick?.(handleMainButtonClick);
      mainButton?.hideProgress?.();
      mainButton?.enable?.();
      mainButton?.hide();
      document.body.classList.remove("telegram-active");
    };
  }, [telegram]);

  useEffect(() => {
    const mainButton = telegram?.MainButton;
    if (!mainButton) return;

    if (isSuccessOpen) {
      mainButton.hideProgress?.();
      mainButton.hide();
      return;
    }

    mainButton.show();
    if (isSending) {
      mainButton.setText("Отправка...");
      mainButton.disable?.();
      mainButton.showProgress?.();
      return;
    }

    mainButton.hideProgress?.();
    mainButton.enable?.();
    mainButton.setText(`Заказать • ${formatPrice(total)}`);
  }, [telegram, total, isSending, isSuccessOpen]);

  const submitOrder = async () => {
    if (isSubmittingRef.current) return;

    setError("");
    setOrderNumber("");

    if (!address.trim()) {
      const message = "Укажите адрес доставки.";
      setError(message);
      if (telegram?.initData && telegram.isVersionAtLeast?.("6.2")) {
        telegram.showAlert?.(message);
      }
      addressRef.current?.focus();
      return;
    }

    if (phone.replace(/\D/g, "").length !== 12) {
      const message = "Введите полный номер в формате +38 (0XX) XXX-XX-XX.";
      setError(message);
      if (telegram?.initData && telegram.isVersionAtLeast?.("6.2")) {
        telegram.showAlert?.(message);
      }
      phoneRef.current?.focus();
      return;
    }

    const isoDate = deliveryDate;
    if (isoDate && !isoToLocalDate(isoDate)) {
      const message = "Выберите корректную дату доставки.";
      setError(message);
      if (telegram?.initData && telegram.isVersionAtLeast?.("6.2")) {
        telegram.showAlert?.(message);
      }
      dateRef.current?.focus();
      return;
    }
    if (isoDate && isoDate < getLocalDateValue()) {
      const message = "Дата доставки не может быть в прошлом.";
      setError(message);
      if (telegram?.initData && telegram.isVersionAtLeast?.("6.2")) {
        telegram.showAlert?.(message);
      }
      dateRef.current?.focus();
      return;
    }

    if (deliveryTime && !isValidTimeMask(deliveryTime)) {
      const message = "Введите время в формате ЧЧ:ММ (24-часовой формат).";
      setError(message);
      if (telegram?.initData && telegram.isVersionAtLeast?.("6.2")) {
        telegram.showAlert?.(message);
      }
      return;
    }
    if (isoDate === getLocalDateValue() && deliveryTime) {
      const currentTime = getLocalTimeValue();
      if (deliveryTime < currentTime) {
        const message = "Выберите время не раньше текущего.";
        setError(message);
        if (telegram?.initData && telegram.isVersionAtLeast?.("6.2")) {
          telegram.showAlert?.(message);
        }
        return;
      }
    }

    const payload = {
      fuel: FUEL_NAME,
      liters,
      totalPrice: total,
      address: address.trim(),
      phone,
      deliveryDate: isoDate,
      deliveryTime,
      comment: comment.trim(),
    };

    isSubmittingRef.current = true;
    setIsSending(true);
    try {
      const response = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json().catch(() => ({}))) as {
        error?: string;
        orderNumber?: string;
      };
      if (!response.ok) {
        throw new Error(result.error || "Не удалось отправить заявку боту.");
      }
      if (!result.orderNumber) {
        throw new Error("Заказ отправлен, но номер не получен. Свяжитесь с оператором.");
      }
      setOrderNumber(result.orderNumber);
    } catch (sendError) {
      const message =
        sendError instanceof TypeError
          ? "Не удалось связаться с сервером заявок. Проверьте подключение и повторите."
          : sendError instanceof Error
            ? sendError.message
            : "Не удалось отправить заявку боту.";
      setError(message);
      telegramHaptics?.notificationOccurred("error");
      return;
    } finally {
      isSubmittingRef.current = false;
      setIsSending(false);
    }

    telegramHaptics?.notificationOccurred("success");
    setIsSuccessOpen(true);
  };
  submitOrderRef.current = () => {
    void submitOrder();
  };

  const resetOrderForm = () => {
    setLiters(20);
    setAddress("");
    setPhone("");
    setDeliveryDate("");
    setIsDatePickerOpen(false);
    setDeliveryTime("");
    setComment("");
    setOrderNumber("");
    setError("");
  };
  const handleSuccessOpenChange = (open: boolean) => {
    setIsSuccessOpen(open);
    if (!open) resetOrderForm();
  };

  const totalPrice = formatPrice(total);

  return (
    <div className="app-backdrop">
      <div className="background-orb background-orb-one" aria-hidden="true" />
      <div className="background-orb background-orb-two" aria-hidden="true" />

      <main className="app-shell">
        <Card className="glass-panel flex items-center justify-between gap-3 p-4">
          <div className="brand">
            <Fuel className="size-5 text-primary" aria-hidden="true" />
            <span>
              FUEL <strong>BAR</strong>
            </span>
          </div>
          <Badge variant="outline" className="delivery-status">
            <span className="status-dot" aria-hidden="true" />
            Доставка открыта
          </Badge>
        </Card>

        <section className="content-section" aria-labelledby="fuel-title">
          <h1 className="section-heading" id="fuel-title">
            Выберите топливо
          </h1>
          <Button
            type="button"
            variant="outline"
            aria-pressed="true"
            className="fuel-choice glass-panel h-auto w-full flex-col gap-1 px-4 py-5"
          >
            <Badge className="hit-badge">Хит</Badge>
            <span className="fuel-name">95 бензин</span>
            <span className="text-sm text-muted-foreground">{pricePerLiter} ₴/л</span>
          </Button>
          <p className="price-rule">
            До {BULK_PRICE_THRESHOLD} л — {STANDARD_PRICE_PER_LITER} ₴/л · свыше{" "}
            {BULK_PRICE_THRESHOLD} л — {BULK_PRICE_PER_LITER} ₴/л
          </p>
        </section>

        <Card className="glass-panel volume-card">
          <CardHeader className="volume-header">
            <CardTitle className="text-sm font-medium">Количество литров</CardTitle>
            <span className="liters-value">
              {liters} <span>л</span>
            </span>
          </CardHeader>
          <CardContent className="volume-content">
            <Slider
              aria-label="Количество литров"
              min={10}
              max={300}
              step={10}
              value={[liters]}
              onValueChange={(value) => {
                setLiters(value[0] ?? 10);
                telegramHaptics?.selectionChanged();
              }}
            />
            <div className="volume-presets" aria-label="Популярный объем">
              {VOLUME_PRESETS.map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={liters === value ? "default" : "outline"}
                  className="volume-chip"
                  aria-pressed={liters === value}
                  onClick={() => {
                    setLiters(value);
                    telegramHaptics?.impactOccurred("light");
                  }}
                >
                  {value} л
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel form-card">
          <CardHeader className="form-header">
            <CardTitle className="section-heading">Куда привезти?</CardTitle>
          </CardHeader>
          <CardContent className="form-fields">
            <div className="field-with-icon">
              <MapPin className="field-icon" aria-hidden="true" />
              <Input
                ref={addressRef}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Адрес или геолокация"
                autoComplete="street-address"
                aria-label="Адрес доставки"
                maxLength={500}
              />
            </div>

            <div className="field-with-icon">
              <Phone className="field-icon" aria-hidden="true" />
              <Input
                ref={phoneRef}
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(maskPhone(event.target.value))}
                placeholder="+38 (0XX) XXX-XX-XX"
                autoComplete="tel"
                aria-label="Номер телефона"
              />
            </div>

            <div className="schedule-fields">
              <div className="schedule-field">
                <Label id="deliveryDateLabel">
                  <CalendarDays aria-hidden="true" />
                  Предпочитаемая дата
                </Label>
                <Popover open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      ref={dateRef}
                      type="button"
                      variant="outline"
                      className="date-picker-trigger"
                      aria-labelledby="deliveryDateLabel"
                    >
                      <CalendarDays aria-hidden="true" />
                      {deliveryDate ? formatDateWithoutYear(deliveryDate) : "Выбрать дату"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="calendar-popup w-auto p-2">
                    <Calendar
                      mode="single"
                      locale={ru}
                      selected={selectedDeliveryDate ?? undefined}
                      defaultMonth={selectedDeliveryDate ?? today}
                      disabled={{ before: today }}
                      onSelect={(date) => {
                        setDeliveryDate(date ? localDateToIso(date) : "");
                        setError("");
                        setIsDatePickerOpen(false);
                      }}
                    />
                    {deliveryDate && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="clear-date-button"
                        onClick={() => {
                          setDeliveryDate("");
                          setIsDatePickerOpen(false);
                        }}
                      >
                        Очистить дату
                      </Button>
                    )}
                  </PopoverContent>
                </Popover>
              </div>
              <div className="schedule-field">
                <Label id="deliveryTimeLabel">
                  <Clock3 aria-hidden="true" />
                  Предпочитаемое время
                </Label>
                <TimePicker
                  value={deliveryTime}
                  minimumTime={minimumDeliveryTime}
                  onChange={(time) => setDeliveryTime(time)}
                />
              </div>
            </div>

            <div className="field-with-icon">
              <MessageCircle className="field-icon" aria-hidden="true" />
              <Input
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Комментарий"
                aria-label="Комментарий"
                maxLength={1000}
              />
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </CardContent>
        </Card>
      </main>

      <Card className="glass-panel bottom-bar">
        <div className="total-info" aria-live="polite">
          <span className="text-xs text-muted-foreground">К оплате:</span>
          <strong>{totalPrice}</strong>
        </div>
        <Button
          type="button"
          size="lg"
          className="order-button"
          disabled={isSending}
          onClick={() => void submitOrder()}
        >
          {isSending ? "Отправка..." : "Заказать"}
          {!isSending && <ArrowRight aria-hidden="true" />}
        </Button>
      </Card>

      <Dialog open={isSuccessOpen} onOpenChange={handleSuccessOpenChange}>
        <DialogContent>
          <DialogHeader>
            <div className="success-icon">
              <Check aria-hidden="true" />
            </div>
            <DialogTitle>Заказ принят!</DialogTitle>
          </DialogHeader>
          <div className="order-summary">
            {orderNumber && <p>Номер заказа: {orderNumber}</p>}
            <p>
              {FUEL_NAME} — {liters} л
            </p>
            <p>Сумма: {totalPrice}</p>
            <p>Адрес: {address.trim()}</p>
            {deliveryDate && <p>Дата доставки: {formatDateWithoutYear(deliveryDate)}</p>}
            {deliveryTime && <p>Время доставки: {deliveryTime}</p>}
            {comment.trim() && <p>Комментарий: {comment.trim()}</p>}
            <p>Оператор свяжется с вами по номеру {phone}.</p>
          </div>
          <Button className="w-full" onClick={() => handleSuccessOpenChange(false)}>
            Отлично
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
