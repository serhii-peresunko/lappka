import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BreedArt } from '@/components/ui/breed-art';
import { BreedField } from '@/components/ui/breed-field';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { FieldIcon } from '@/components/ui/field-icon';
import { PHOTO_CIRCLE, PhotoCircle } from '@/components/ui/photo-circle';
import { SymbolIcon } from '@/components/ui/symbol-icon';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTask } from '@/hooks/use-task';
import { useTheme } from '@/hooks/use-theme';
import { pickPetPhoto } from '@/lib/pick-photo';
import { useI18n } from '@/i18n';
import { parseInstagram } from '@/lib/instagram';
import { ensureReminderPermission } from '@/lib/reminders';
import { useSession, type PetSex } from '@/providers/session';

const MAX_YEARS = 30;
const MAX_BIO = 280;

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

/** Step 3: breed, name, birth date (or approximate age) and a few words about the pet. */
export default function PetDetailsScreen() {
  const theme = useTheme();
  const { t } = useI18n();
  const { draftPetType, setDraftPetType, savePet } = useSession();
  // The layout only shows this screen once a type is chosen.
  const type = draftPetType ?? 'dog';

  const { pending, run } = useTask();
  const [breed, setBreed] = useState('');
  const [name, setName] = useState('');
  const [sex, setSex] = useState<PetSex | null>(null);
  const [knowsBirthDate, setKnowsBirthDate] = useState(true);
  const [birth, setBirth] = useState('');
  const [years, setYears] = useState('');
  const [months, setMonths] = useState('');
  const [lastVaccine, setLastVaccine] = useState('');
  const [bio, setBio] = useState('');
  const [instagram, setInstagram] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [chipped, setChipped] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const birthDate = parseBirthDate(birth);
  const approxAgeMonths = Number(years || 0) * 12 + Number(months || 0);

  const instagramHandle = parseInstagram(instagram);
  const lastVaccineDate = parseBirthDate(lastVaccine);

  const errors = {
    lastVaccine: lastVaccine && !lastVaccineDate ? t('pet.errLastVaccine') : undefined,
    instagram: instagramHandle === undefined ? t('pet.errInstagram') : undefined,
    breed: breed.trim() ? undefined : t('pet.errBreed'),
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

  // One question per screen: breed (with the photo), name, sex, birthday, last vaccination, the rest.
  const [sub, setSub] = useState(0);
  const LAST = 5;
  const stepError = [errors.breed, errors.name, errors.sex, errors.age, errors.lastVaccine, errors.instagram][sub];

  function finish() {
    if (!sex) return;
    void run(async () => {
      // The yearly vaccination notice needs the permission to notify; ask for it only when there is a date to remind of.
      if (lastVaccineDate) await ensureReminderPermission();
      await savePet({
        type,
        name: name.trim(),
        sex,
        birthDate: knowsBirthDate ? birthDate : null,
        approxAgeMonths: knowsBirthDate ? null : approxAgeMonths,
        breed: breed.trim(),
        bio: bio.trim(),
        instagram: instagramHandle ?? null,
        photo,
        chipped,
        // Verification comes later (from a vet), never from the owner's own form.
        verified: false,
      }, lastVaccineDate);
    });
  }

  function next() {
    setSubmitted(true);
    if (stepError) return;
    setSubmitted(false);
    if (sub === LAST) finish();
    else setSub(sub + 1);
  }

  // The optional steps can be skipped: the value is dropped.
  function skip() {
    setSubmitted(false);
    if (sub === 4) setLastVaccine('');
    if (sub === LAST) finish();
    else setSub(sub + 1);
  }

  const titles = [
    t('pet.q.breed'),
    t(type === 'cat' ? 'pet.q.nameCat' : 'pet.q.nameDog'),
    t('pet.q.sex'),
    t('pet.q.dob'),
    t('pet.q.vaccine'),
    t('pet.q.more'),
  ];
  const optional = sub >= 4;
  const shown = (field?: string) => (submitted ? field : undefined);

  return (
    <FormScreen
      logo
      step={3 + sub}
      steps={8}
      eyebrow={t('step', { n: 3 + sub, total: 8 })}
      title={titles[sub]}
      onBack={() => (sub > 0 ? (setSubmitted(false), setSub(sub - 1)) : setDraftPetType(null))}
      footer={
        <>
          <Button title={sub === LAST ? t('pet.finish') : t('continue')} loading={pending} onPress={next} />
          {optional ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={skip} style={styles.skip}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.toggleText}>
                {t('pet.skip')}
              </ThemedText>
            </Pressable>
          ) : null}
        </>
      }>
      {/* The pet's portrait stays on top the whole way: its photo, the breed's picture, or an empty circle. */}
      <PhotoCircle
        empty={!photo && !breed.trim()}
        label={t(photo ? 'pet.changePhoto' : 'pet.addPhoto')}
        onPress={async () => {
          const uri = await pickPetPhoto();
          if (uri) setPhoto(uri);
        }}>
        {photo ? (
          <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" contentPosition="top" />
        ) : breed.trim() ? (
          <View style={styles.portrait}>
            <BreedArt type={type} breed={breed} size={112} />
          </View>
        ) : (
          <View style={styles.emptyPhoto}>
            <SymbolIcon ios="photo" material="image" color={theme.highlight} size={36} />
            <ThemedText type="smallBold" style={[styles.emptyText, { color: theme.heading }]}>
              {t('pet.addPhoto')}
            </ThemedText>
          </View>
        )}
      </PhotoCircle>

      {sub === 0 ? <BreedField type={type} value={breed} onChange={setBreed} error={shown(errors.breed)} /> : null}

      {sub === 1 ? (
        <TextField
          icon={{ ios: 'tag.fill', material: 'sell' }}
          label={t('pet.name')}
          placeholder={t(type === 'cat' ? 'pet.namePlaceholderCat' : 'pet.namePlaceholderDog')}
          value={name}
          onChangeText={setName}
          error={shown(errors.name)}
          autoCapitalize="words"
          maxLength={60}
          autoFocus
          returnKeyType="next"
          onSubmitEditing={next}
        />
      ) : null}

      {sub === 2 ? (
        <View style={styles.group}>
          <View accessibilityRole="radiogroup" accessibilityLabel={t('pet.sex')} style={styles.row}>
            {(['male', 'female'] as const).map((option) => {
              const selected = sex === option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => setSex(option)}
                  style={[
                    styles.sex,
                    {
                      borderColor: submitted && errors.sex ? theme.danger : selected ? theme.primary : theme.outline,
                      backgroundColor: selected ? theme.primary : theme.surface,
                    },
                  ]}>
                  <ThemedText style={[styles.sexSign, { color: selected ? theme.onPrimary : theme.highlight }]}>
                    {option === 'male' ? '♂︎' : '♀︎'}
                  </ThemedText>
                  <ThemedText type="smallBold" style={{ color: selected ? theme.onPrimary : theme.text, fontSize: 15 }}>
                    {t(option)}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          {submitted && errors.sex ? (
            <ThemedText type="small" style={{ color: theme.danger }}>
              {errors.sex}
            </ThemedText>
          ) : null}
        </View>
      ) : null}

      {sub === 3 ? (
        <View style={styles.age}>
          {knowsBirthDate ? (
            <TextField
              icon={{ ios: 'gift.fill', material: 'cake' }}
              label={t('pet.dob')}
              placeholder={t('datePlaceholder')}
              value={birth}
              onChangeText={(text) => setBirth(formatBirthDate(text))}
              error={shown(errors.age)}
              keyboardType="number-pad"
              maxLength={10}
              autoFocus
            />
          ) : (
            <>
              <View style={styles.row}>
                <View style={styles.half}>
                  <TextField
                    icon={{ ios: 'gift.fill', material: 'cake' }}
                    label={t('pet.years')}
                    placeholder="0"
                    value={years}
                    onChangeText={(text) => setYears(digitsOnly(text))}
                    keyboardType="number-pad"
                    maxLength={2}
                  />
                </View>
                <View style={styles.half}>
                  <TextField
                    icon={{ ios: 'calendar', material: 'calendar_month' }}
                    label={t('pet.months')}
                    placeholder="0"
                    value={months}
                    onChangeText={(text) => setMonths(digitsOnly(text))}
                    keyboardType="number-pad"
                    maxLength={2}
                  />
                </View>
              </View>
              {submitted && errors.age ? (
                <ThemedText type="small" style={{ color: theme.danger }}>
                  {errors.age}
                </ThemedText>
              ) : null}
            </>
          )}
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setKnowsBirthDate((value) => !value)}
            style={styles.toggle}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.toggleText}>
              {knowsBirthDate ? t('pet.dontKnowDate') : t('pet.knowDate')}
            </ThemedText>
          </Pressable>
        </View>
      ) : null}

      {sub === 4 ? (
        <TextField
          icon={{ ios: 'syringe.fill', material: 'vaccines' }}
          label={t('pet.lastVaccine')}
          placeholder={t('datePlaceholder')}
          value={lastVaccine}
          onChangeText={(text) => setLastVaccine(formatBirthDate(text))}
          error={shown(errors.lastVaccine)}
          hint={t('pet.lastVaccineHint')}
          keyboardType="number-pad"
          maxLength={10}
          autoFocus
        />
      ) : null}

      {sub === 5 ? (
        <>
          <TextField
            icon={{ ios: 'text.bubble.fill', material: 'chat_bubble' }}
            label={t('pet.info')}
            placeholder={t('pet.infoPlaceholder')}
            value={bio}
            onChangeText={setBio}
            multiline
            maxLength={MAX_BIO}
            hint={bio ? `${bio.length}/${MAX_BIO}` : undefined}
          />
          <View style={[styles.chip, { backgroundColor: theme.surface, borderColor: theme.outline }]}>
            <FieldIcon icon={{ ios: 'memorychip', material: 'memory' }} />
            <ThemedText style={styles.chipText}>{t('pet.chip')}</ThemedText>
            {/* The switch reports no height of its own here and would hang above the middle: give it a box. */}
            <View style={styles.switchBox}>
              <Switch
                accessibilityLabel={t('pet.chip')}
                value={chipped}
                onValueChange={setChipped}
                trackColor={{ true: theme.primary, false: theme.track }}
                ios_backgroundColor={theme.track}
              />
            </View>
          </View>
          <TextField
            icon={{ ios: 'at', material: 'alternate_email' }}
            label={t('pet.instagram')}
            placeholder="yourpet"
            value={instagram}
            onChangeText={setInstagram}
            error={shown(errors.instagram)}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
        </>
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  // The portrait's neck runs off the bottom of the circle.
  portrait: { alignSelf: 'center', marginTop: 'auto' },
  photo: { width: PHOTO_CIRCLE, height: PHOTO_CIRCLE },
  // Raised a little, so the camera badge does not cover the words.
  emptyPhoto: { alignItems: 'center', gap: Spacing.one, marginBottom: 20 },
  emptyText: { fontSize: 12, lineHeight: 16 },
  group: { gap: Spacing.two },
  age: { gap: Spacing.one },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  sex: { flex: 1, flexDirection: 'row', gap: 6, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderRadius: 999 },
  sexSign: { fontSize: 20, lineHeight: 24 },
  skip: { alignSelf: 'center', minHeight: 32, justifyContent: 'center' },
  toggle: { alignSelf: 'flex-end', minHeight: 28, justifyContent: 'center', paddingHorizontal: Spacing.two },
  toggleText: { textDecorationLine: 'underline' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingLeft: 8, paddingRight: 14, borderWidth: 1.5, borderRadius: 29 },
  chipText: { flex: 1, fontSize: 16 },
  switchBox: { width: 64, height: 28 },
});
