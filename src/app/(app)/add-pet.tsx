import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { Button, Text } from '@/components/text';
import { Field, Screen } from '@/components/plain';
import { breedName, breedsFor } from '@/data/breeds';
import { COUNTRY_CODES, countryName } from '@/data/countries';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { toIso } from '@/lib/dates';
import { ensureReminderPermission } from '@/lib/reminders';
import { useSession, type PetSex, type PetType } from '@/providers/session';

const MAX_YEARS = 30;
const EARLIEST_BIRTH = new Date(1990, 0, 1);
/** Noon, so the day never shifts with the time zone. */
const dayOf = (iso: string | null) => (iso ? new Date(`${iso}T12:00:00`) : null);

const digitsOnly = (text: string) => text.replace(/\D/g, '').slice(0, 2);

/** Adding a pet: everything about it on one screen. Opened from home. */
export default function AddPetScreen() {
  const { t, lang } = useI18n();
  const { savePet } = useSession();
  const router = useRouter();
  const [type, setType] = useState<PetType>('dog');

  const { pending, run } = useTask();
  const [name, setName] = useState('');
  const [breed, setBreed] = useState('');
  const [pickingBreed, setPickingBreed] = useState(false);
  const [breedSearch, setBreedSearch] = useState('');
  const [sex, setSex] = useState<PetSex | null>(null);
  const [knowsBirthDate, setKnowsBirthDate] = useState(true);
  const [birthDate, setBirthDate] = useState<string | null>(null);
  const [years, setYears] = useState('');
  const [months, setMonths] = useState('');
  const [lastVaccineDate, setLastVaccineDate] = useState<string | null>(null);
  const [chipped, setChipped] = useState(false);
  const [country, setCountry] = useState('UA');
  const [pickingCountry, setPickingCountry] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const approxAgeMonths = Number(years || 0) * 12 + Number(months || 0);

  const errors = {
    name: name.trim() ? undefined : t(type === 'cat' ? 'pet.errNameCat' : 'pet.errNameDog'),
    sex: sex ? undefined : t('pet.errSex'),
    breed: breed ? undefined : t('pet.errBreed'),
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
        breed,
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

  const query = breedSearch.trim().toLowerCase();
  // "Mixed breed" stays first; the rest go by the name shown, which differs by language.
  const [mixed, ...purebred] = breedsFor(type);
  const breeds = [mixed, ...purebred.sort((x, y) => breedName(x, lang).localeCompare(breedName(y, lang), lang))].filter((item) =>
    breedName(item, lang).toLowerCase().includes(query),
  );

  const firstError = [errors.sex, errors.name, errors.breed, errors.age].find(Boolean);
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
            onPress={() => {
              // A dog's breed means nothing for a cat.
              if (option !== type) setBreed('');
              setType(option);
            }}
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

      <Button title={`${t('pet.breed')}: ${breed ? breedName(breed, lang) : t('pet.chooseBreed')}`} onPress={() => setPickingBreed((value) => !value)} />
      {shown(errors.breed) ? <Text>{errors.breed}</Text> : null}
      {pickingBreed ? (
        <>
          <Field label={t('pet.searchBreeds')} value={breedSearch} onChangeText={setBreedSearch} autoCorrect={false} />
          {breeds.map((item) => (
            <Button
              key={item}
              title={`${item === breed ? '● ' : '○ '}${breedName(item, lang)}`}
              onPress={() => {
                setBreed(item);
                setBreedSearch('');
                setPickingBreed(false);
              }}
            />
          ))}
        </>
      ) : null}

      {knowsBirthDate ? (
        <DateField
          label={t('pet.dob')}
          mode="date"
          value={dayOf(birthDate)}
          minimumDate={EARLIEST_BIRTH}
          maximumDate={new Date()}
          onChange={(picked) => setBirthDate(toIso(picked))}
          error={shown(errors.age)}
        />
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

      <DateField
        label={t('pet.lastVaccine')}
        mode="date"
        value={dayOf(lastVaccineDate)}
        maximumDate={new Date()}
        onChange={(picked) => setLastVaccineDate(toIso(picked))}
        onClear={() => setLastVaccineDate(null)}
      />
      <Text>{t('pet.lastVaccineHint')}</Text>
      {/* Repeated by the button: the field with the mistake may be off screen. */}
      {submitted && firstError ? <Text>{firstError}</Text> : null}
      <Button title={t('pet.finish')} disabled={pending} onPress={finish} />
    </Screen>
  );
}
