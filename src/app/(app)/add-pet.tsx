import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { Button, Text } from '@/components/text';
import { Field, Screen } from '@/components/plain';
import { COUNTRY_CODES, countryName } from '@/data/countries';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { ensureReminderPermission } from '@/lib/reminders';
import { useSession, type PetSex, type PetType } from '@/providers/session';

const MAX_YEARS = 30;

/** "15022024" -> "15.02.2024": keeps only digits and inserts the dots while typing. */
function formatBirthDate(input: string) {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean).join('.');
}

/** "15.02.2024" -> "2024-02-15", or null when it is not a real date or lies in the future. */
function parseBirthDate(text: string): string | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text);
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  const date = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  const real =
    date.getFullYear() === Number(yyyy) && date.getMonth() === Number(mm) - 1 && date.getDate() === Number(dd);
  if (!real || date > new Date() || Number(yyyy) < 1990) return null;
  return `${yyyy}-${mm}-${dd}`;
}

const digitsOnly = (text: string) => text.replace(/\D/g, '').slice(0, 2);

/** Adding a pet: everything about it on one screen. Opened from home. */
export default function AddPetScreen() {
  const { t, lang } = useI18n();
  const { savePet } = useSession();
  const router = useRouter();
  const [type, setType] = useState<PetType>('dog');

  const { pending, run } = useTask();
  const [name, setName] = useState('');
  const [sex, setSex] = useState<PetSex | null>(null);
  const [knowsBirthDate, setKnowsBirthDate] = useState(true);
  const [birth, setBirth] = useState('');
  const [years, setYears] = useState('');
  const [months, setMonths] = useState('');
  const [lastVaccine, setLastVaccine] = useState('');
  const [chipped, setChipped] = useState(false);
  const [country, setCountry] = useState('UA');
  const [pickingCountry, setPickingCountry] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const birthDate = parseBirthDate(birth);
  const approxAgeMonths = Number(years || 0) * 12 + Number(months || 0);

  const lastVaccineDate = parseBirthDate(lastVaccine);

  const errors = {
    lastVaccine: lastVaccine && !lastVaccineDate ? t('pet.errLastVaccine') : undefined,
    name: name.trim() ? undefined : t(type === 'cat' ? 'pet.errNameCat' : 'pet.errNameDog'),
    sex: sex ? undefined : t('pet.errSex'),
    age: knowsBirthDate
      ? birthDate
        ? undefined
        : t('pet.errDate')
      : !years && !months
        ? t('pet.errAgeEmpty')
        : Number(years || 0) > MAX_YEARS || Number(months || 0) > 11
          ? t('pet.errAgeRange', { y: MAX_YEARS })
          : approxAgeMonths === 0
            ? t('pet.errAgeZero')
            : undefined,
  };

  function finish() {
    setSubmitted(true);
    if (firstError || !sex) return;
    const save = async () => {
      // The yearly vaccination notice needs the permission to notify; ask for it only when there is a date to remind of.
      if (lastVaccineDate) await ensureReminderPermission();
      await savePet({
        type,
        name: name.trim(),
        sex,
        birthDate: knowsBirthDate ? birthDate : null,
        approxAgeMonths: knowsBirthDate ? null : approxAgeMonths,
        // Not asked when a pet is added.
        breed: '',
        bio: '',
        instagram: null,
        photo: null,
        chipped,
        country,
        // Verification comes later (from a vet), never from the owner's own form.
        verified: false,
      }, lastVaccineDate);
    };
    void run(save).then((saved) => {
      if (saved) router.back();
    });
  }

  const firstError = [errors.sex, errors.name, errors.age, errors.lastVaccine].find(Boolean);
  const shown = (field?: string) => (submitted ? field : undefined);

  return (
    <Screen>
      <Button title={t('back')} onPress={() => router.back()} />
      <Text accessibilityRole="header">{t(type === 'cat' ? 'pet.titleCat' : 'pet.titleDog')}</Text>

      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row' }}>
        {(['dog', 'cat'] as const).map((option) => (
          <Button
            key={option}
            title={`${type === option ? '● ' : '○ '}${t(option)}`}
            onPress={() => setType(option)}
          />
        ))}
      </View>

      <View accessibilityRole="radiogroup" accessibilityLabel={t('pet.sex')} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text>{t('pet.sex')}</Text>
        {(['male', 'female'] as const).map((option) => (
          <Button key={option} title={`${sex === option ? '● ' : '○ '}${t(option)}`} onPress={() => setSex(option)} />
        ))}
      </View>
      {shown(errors.sex) ? <Text>{errors.sex}</Text> : null}

      <Field
        label={t('pet.name')}
        placeholder={t(type === 'cat' ? 'pet.namePlaceholderCat' : 'pet.namePlaceholderDog')}
        value={name}
        onChangeText={setName}
        error={shown(errors.name)}
        autoCapitalize="words"
        maxLength={60}
      />

      {knowsBirthDate ? (
        <Field label={t('pet.dob')} placeholder={t('datePlaceholder')} value={birth} onChangeText={(text) => setBirth(formatBirthDate(text))} error={shown(errors.age)} keyboardType="number-pad" maxLength={10} />
      ) : (
        <>
          <Field label={t('pet.years')} placeholder="0" value={years} onChangeText={(text) => setYears(digitsOnly(text))} keyboardType="number-pad" maxLength={2} />
          <Field label={t('pet.months')} placeholder="0" value={months} onChangeText={(text) => setMonths(digitsOnly(text))} keyboardType="number-pad" maxLength={2} error={shown(errors.age)} />
        </>
      )}
      <Button title={knowsBirthDate ? t('pet.dontKnowDate') : t('pet.knowDate')} onPress={() => setKnowsBirthDate((value) => !value)} />

      <Button title={`${t('pet.country')}: ${countryName(country, lang)}`} onPress={() => setPickingCountry((value) => !value)} />
      {pickingCountry
        ? COUNTRY_CODES.map((code) => (
            <Button
              key={code}
              title={`${code === country ? '● ' : '○ '}${countryName(code, lang)}`}
              onPress={() => {
                setCountry(code);
                setPickingCountry(false);
              }}
            />
          ))
        : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text>{t('pet.chip')}</Text>
        <Switch accessibilityLabel={t('pet.chip')} value={chipped} onValueChange={setChipped} />
      </View>

      <Field label={t('pet.lastVaccine')} placeholder={t('datePlaceholder')} value={lastVaccine} onChangeText={(text) => setLastVaccine(formatBirthDate(text))} error={shown(errors.lastVaccine)} keyboardType="number-pad" maxLength={10} />
      <Text>{t('pet.lastVaccineHint')}</Text>
      {/* Repeated by the button: the field with the mistake may be off screen. */}
      {submitted && firstError ? <Text>{firstError}</Text> : null}
      <Button title={t('pet.finish')} disabled={pending} onPress={finish} />
    </Screen>
  );
}
