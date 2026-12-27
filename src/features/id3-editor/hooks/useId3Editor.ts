import {useCallback, useEffect, useRef, useState} from 'react';
import {downloadBlob} from '../../../shared/utils/formatters';
import {logFeatureError} from '../../../shared/utils/logger';
import {EMPTY_ID3_TAGS, validateId3Form} from '../logic';
import {createSampleMp3AndCover, readMp3FileTags, writeId3TagsToMp3} from '../processor';
import type {CoverArtAsset, Id3TagForm, TaggedMp3Output} from '../types';

export function useId3Editor() {
  const [mp3File, setMp3File] = useState<File | null>(null);
  const [form, setForm] = useState<Id3TagForm>(EMPTY_ID3_TAGS);
  const [coverArt, setCoverArt] = useState<CoverArtAsset | null>(null);
  const [output, setOutput] = useState<TaggedMp3Output | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const coverRef = useRef<CoverArtAsset | null>(null);
  const outputRef = useRef<TaggedMp3Output | null>(null);
  coverRef.current = coverArt;
  outputRef.current = output;

  useEffect(() => {
    return () => {
      if (coverRef.current) URL.revokeObjectURL(coverRef.current.previewUrl);
      if (outputRef.current) URL.revokeObjectURL(outputRef.current.url);
    };
  }, []);

  const loadMp3Files = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setErrorMessage(null);
    try {
      const parsed = await readMp3FileTags(file);
      if (coverRef.current) URL.revokeObjectURL(coverRef.current.previewUrl);
      if (outputRef.current) URL.revokeObjectURL(outputRef.current.url);
      setMp3File(file);
      setOutput(null);
      setCoverArt(parsed.coverArt);
      setForm({
        ...EMPTY_ID3_TAGS,
        ...parsed.tags,
      });
    } catch (error) {
      setErrorMessage(logFeatureError('id3-editor', 'loadMp3Files', error));
    }
  }, []);

  const selectCoverImage = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Cover artwork must be a JPEG or PNG image.');
      return;
    }
    setErrorMessage(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const previewUrl = URL.createObjectURL(file);
      if (coverRef.current) URL.revokeObjectURL(coverRef.current.previewUrl);
      setCoverArt({
        bytes,
        mimeType: file.type,
        previewUrl,
        filename: file.name,
      });
    } catch (error) {
      setErrorMessage(logFeatureError('id3-editor', 'selectCoverImage', error));
    }
  }, []);

  const clearCoverArt = useCallback(() => {
    if (coverRef.current) URL.revokeObjectURL(coverRef.current.previewUrl);
    setCoverArt(null);
  }, []);

  const loadSampleMp3 = useCallback(async () => {
    setErrorMessage(null);
    try {
      const {mp3File: sampleMp3, coverFile} = await createSampleMp3AndCover();
      await loadMp3Files([sampleMp3]);
      await selectCoverImage(coverFile);
    } catch (error) {
      setErrorMessage(logFeatureError('id3-editor', 'loadSampleMp3', error));
    }
  }, [loadMp3Files, selectCoverImage]);

  const writeAndPrepareDownload = useCallback(async () => {
    if (!mp3File) return;
    const validationError = validateId3Form(form);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    try {
      const written = await writeId3TagsToMp3(mp3File, form, coverArt);
      const url = URL.createObjectURL(written.blob);
      if (outputRef.current) URL.revokeObjectURL(outputRef.current.url);
      setOutput({
        blob: written.blob,
        url,
        filename: written.filename,
        size: written.blob.size,
        verifiedTags: written.verifiedTags,
        hasCoverArt: written.hasCoverArt,
      });
    } catch (error) {
      setErrorMessage(logFeatureError('id3-editor', 'writeAndPrepareDownload', error));
    } finally {
      setIsSaving(false);
    }
  }, [mp3File, form, coverArt]);

  const downloadTaggedMp3 = useCallback(() => {
    if (!output) return;
    downloadBlob(output.blob, output.filename);
  }, [output]);

  const resetAll = useCallback(() => {
    if (coverRef.current) URL.revokeObjectURL(coverRef.current.previewUrl);
    if (outputRef.current) URL.revokeObjectURL(outputRef.current.url);
    setMp3File(null);
    setCoverArt(null);
    setOutput(null);
    setForm(EMPTY_ID3_TAGS);
    setErrorMessage(null);
  }, []);

  return {
    mp3File,
    form,
    setForm,
    coverArt,
    output,
    isSaving,
    errorMessage,
    loadMp3Files,
    selectCoverImage,
    clearCoverArt,
    loadSampleMp3,
    writeAndPrepareDownload,
    downloadTaggedMp3,
    resetAll,
  };
}
