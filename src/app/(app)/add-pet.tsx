import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { SelectField } from '@/components/select-field';
import { PetIcon, SexIcon } from '@/components/pet-icons';
import { ActionButton, Card, ChoiceCard, Field, Screen, Title } from '@/components/plain';
import { Button, Text } from '@/components/text';
import { breedName, breedsFor } from '@/data/breeds';
import { COUNTRY_CODES, countryName, flagOf } from '@/data/countries';
import { useTask } from '@/hooks/use-task';
import { useI18n } from '@/i18n';
import { toIso } from '@/lib/dates';
import { ensureReminderPermission } from '@/lib/reminders';
import { useSession, type PetSex, type PetType } from '@/providers/session';
import { useColors } from '@/lib/theme';

const MAX_YEARS = 30;
const EARLIEST_BIRTH = new Date(1990, 0, 1);
/** Noon, so the day never shifts with the time zone. */
const dayOf = (iso: string | null) => (iso ? new Date(`${iso}T12:00:00`) : null);

const digitsOnly = (text: string) => text.replace(/\D/g, '').slice(0, 2);

/** Adding a pet: everything about it on one screen. Opened from home. */
export default function AddPetScreen() {
  const c = useColors();
  const { t, lang } = useI18n();
  const { savePet } = useSession();
  const router = useRouter();
  const [type, setType] = useState<PetType>('dog');

  const { pending, run } = useTask();
  const [name, setName] = useState('');
  const [breed, setBreed] = useState('');
  const [sex, setSex] = useState<PetSex | null>(null);
  const [knowsBirthDate, setKnowsBirthDate] = useState(true);
  const [birthDate, setBirthDate] = useState<string | null>(null);
  const [years, setYears] = useState('');
  const [months, setMonths] = useState('');
  const [lastVaccineDate, setLastVaccineDate] = useState<string | null>(null);
  const [chipped, setChipped] = useState(false);
  const [country, setCountry] = useState('UA');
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
      await savePet(
        {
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
        },
        lastVaccineDate,
      );
    };
    void run(save).then((saved) => {
      if (saved) router.back();
    });
  }

  // "Mixed breed" stays first; the rest go by the name shown, which differs by language.
  const [mixed, ...purebred] = breedsFor(type);
  const breeds = [mixed, ...purebred.sort((x, y) => breedName(x, lang).localeCompare(breedName(y, lang), lang))];

  const firstError = [errors.sex, errors.name, errors.breed, errors.age].find(Boolean);
  const shown = (field?: string) => (submitted ? field : undefined);

  return (
    <Screen gap={24}>
      <Title gap={24}>{t(type === 'cat' ? 'pet.titleCat' : 'pet.titleDog')}</Title>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        {(['dog', 'cat'] as const).map((option) => (
          <ChoiceCard
            key={option}
            label={t(option)}
            icon={(color) => <PetIcon type={option} color={color} size={36} />}
            selected={type === option}
            onPress={() => {
              // A dog's breed means nothing for a cat.
              if (option !== type) setBreed('');
              setType(option);
            }}
          />
        ))}
      </View>

      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 13, color: c.muted }}>{t('pet.sex')}</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {(['male', 'female'] as const).map((option) => (
            <ChoiceCard
              key={option}
              height={72}
              label={t(option)}
              icon={(color) => <SexIcon sex={option} color={color} size={28} />}
              selected={sex === option}
              onPress={() => setSex(option)}
            />
          ))}
        </View>
        {shown(errors.sex) ? <Text style={{ fontSize: 13, color: '#D92D20' }}>{errors.sex}</Text> : null}
      </View>

      <View style={{ gap: 16 }}>
        <Field
          label={t('pet.name')}
          placeholder={t(type === 'cat' ? 'pet.namePlaceholderCat' : 'pet.namePlaceholderDog')}
          value={name}
          onChangeText={setName}
          error={shown(errors.name)}
          autoCapitalize="words"
          maxLength={60}
        />

        <SelectField
          label={t('pet.breed')}
          value={breed || undefined}
          placeholder={t('pet.chooseBreed')}
          searchPlaceholder={t('pet.searchBreeds')}
          options={breeds.map((item) => ({ value: item, label: breedName(item, lang) }))}
          onSelect={setBreed}
          error={shown(errors.breed)}
        />

        <SelectField
          label={t('pet.country')}
          value={country}
          placeholder=""
          searchPlaceholder={t('pet.searchCountries')}
          options={COUNTRY_CODES.map((code) => ({ value: code, label: `${flagOf(code)}  ${countryName(code, lang)}` }))}
          onSelect={setCountry}
        />
      </View>

      <Card>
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
          <View style={{ gap: 16 }}>
            <Field
              label={t('pet.years')}
              placeholder="0"
              value={years}
              onChangeText={(text) => setYears(digitsOnly(text))}
              keyboardType="number-pad"
              maxLength={2}
            />
            <Field
              label={t('pet.months')}
              placeholder="0"
              value={months}
              onChangeText={(text) => setMonths(digitsOnly(text))}
              keyboardType="number-pad"
              maxLength={2}
              error={shown(errors.age)}
            />
          </View>
        )}
        <Button title={knowsBirthDate ? t('pet.dontKnowDate') : t('pet.knowDate')} onPress={() => setKnowsBirthDate((value) => !value)} />
      </Card>

      <Card>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text style={{ fontSize: 16 }}>{t('pet.chip')}</Text>
          <Switch accessibilityLabel={t('pet.chip')} value={chipped} onValueChange={setChipped} trackColor={{ true: c.switchOn }} />
        </View>
      </Card>

      <View style={{ gap: 8 }}>
        <Card>
          <DateField
            label={t('pet.lastVaccine')}
            mode="date"
            value={dayOf(lastVaccineDate)}
            maximumDate={new Date()}
            onChange={(picked) => setLastVaccineDate(toIso(picked))}
            onClear={() => setLastVaccineDate(null)}
          />
        </Card>
        <Text style={{ fontSize: 13, color: c.muted, paddingHorizontal: 4 }}>{t('pet.lastVaccineHint')}</Text>
      </View>

      <View style={{ gap: 12 }}>
        {/* Repeated by the button: the field with the mistake may be off screen. */}
        {submitted && firstError ? <Text style={{ fontSize: 13, color: '#D92D20' }}>{firstError}</Text> : null}
        <ActionButton filled title={t('pet.finish')} disabled={pending} onPress={finish} />
      </View>
    </Screen>
  );
}
