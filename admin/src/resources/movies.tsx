import {
  List, Datagrid, TextField, NumberField, BooleanField, DateField,
  Edit, SimpleForm, TextInput, NumberInput, BooleanInput, SelectArrayInput,
  Create, EditButton, DeleteButton, FilterButton, TopToolbar,
  CreateButton, ExportButton, useGetList, FunctionField,
} from 'react-admin';

// Fetch genres for the multi-select input
const useGenreChoices = () => {
  const { data } = useGetList('genres', { pagination: { page: 1, perPage: 100 }, sort: { field: 'name', order: 'ASC' } });
  return (data || []).map((g: any) => ({ id: g.id, name: g.name }));
};

const ListActions = () => (
  <TopToolbar>
    <FilterButton />
    <CreateButton />
    <ExportButton />
  </TopToolbar>
);

const movieFilters = [
  <TextInput key="title" source="title" label="Search title" alwaysOn />,
  <BooleanInput key="published" source="is_published" label="Published" />,
];

export const MovieList = () => (
  <List filters={movieFilters} actions={<ListActions />} sort={{ field: 'created_at', order: 'DESC' }}>
    <Datagrid rowClick="edit">
      <TextField source="title" />
      <NumberField source="release_year" label="Year" />
      <NumberField source="rating" options={{ maximumFractionDigits: 1 }} />
      <NumberField source="duration_min" label="Duration (min)" />
      <BooleanField source="is_published" label="Published" />
      <FunctionField label="Genres" render={(record: any) => {
        const genres = record?.genres;
        if (!genres || !Array.isArray(genres)) return '–';
        return genres.map((g: any) => g.name).join(', ');
      }} />
      <DateField source="created_at" label="Created" showTime={false} />
      <EditButton />
      <DeleteButton />
    </Datagrid>
  </List>
);

const MovieForm = () => {
  const genreChoices = useGenreChoices();
  return (
    <SimpleForm>
      <TextInput source="title" fullWidth required />
      <TextInput source="description" multiline rows={4} fullWidth />
      <NumberInput source="release_year" label="Release Year" />
      <NumberInput source="rating" min={0} max={10} step={0.1} />
      <NumberInput source="duration_min" label="Duration (minutes)" min={1} />
      <TextInput source="poster_url" label="Poster URL" fullWidth />
      <TextInput source="video_url" label="Video URL" fullWidth />
      <TextInput source="trailer_url" label="Trailer URL" fullWidth />
      <TextInput source="language" label="Language (ISO 639-1)" />
      <SelectArrayInput source="genre_ids" label="Genres" choices={genreChoices} />
      <BooleanInput source="is_published" label="Published" />
    </SimpleForm>
  );
};

export const MovieEdit = () => (
  <Edit>
    <MovieForm />
  </Edit>
);

export const MovieCreate = () => (
  <Create>
    <MovieForm />
  </Create>
);
